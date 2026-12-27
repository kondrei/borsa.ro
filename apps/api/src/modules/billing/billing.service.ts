import {
  SUBSCRIPTION_STATUS,
  type CancelSubscriptionRequest,
  type CreatePlanRequest,
  type CreateSubscriptionRequest,
  type EFacturaPayloadResponse,
  type ListPlansQuery,
  type ListSubscriptionsQuery,
  type ListWebhookEventsQuery,
  type PaymentWebhookEventResponse,
  type PlanResponse,
  type SubscriptionResponse,
  type UpdatePlanRequest,
} from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { DOMAIN_EVENT, type AuditLogEventPayload } from '../../common/events/domain-events.js';
import {
  createPaginatedResult,
  type PaginatedResult,
} from '../../common/pagination/paginated-result.js';
import {
  USER_READ_PORT,
  type AuthenticatedUser,
  type UserReadPort,
} from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { BillingMapper } from './billing.mapper.js';
import { EFacturaMapper } from './efactura.mapper.js';
import { PaymentWebhookEventRepository } from './repositories/payment-webhook-event.repository.js';
import { PlanRepository } from './repositories/plan.repository.js';
import { SubscriptionRepository } from './repositories/subscription.repository.js';
import { PaymentGatewayRegistry } from './strategies/payment-gateway.registry.js';
import { assertSubscriptionStatusTransition } from './subscription-state-machine.js';

@Injectable()
export class BillingService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly config: AppConfigService,
    private readonly planRepository: PlanRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly webhookEventRepository: PaymentWebhookEventRepository,
    private readonly gatewayRegistry: PaymentGatewayRegistry,
    private readonly mapper: BillingMapper,
    private readonly eFacturaMapper: EFacturaMapper,
    private readonly eventEmitter: EventEmitter2,
    @Inject(USER_READ_PORT) private readonly userReadPort: UserReadPort,
  ) {}

  public async listPublicPlans(query: ListPlansQuery): Promise<PaginatedResult<PlanResponse>> {
    const { items, total } = await this.planRepository.findPaginated(query, {
      forceActiveOnly: true,
    });
    return createPaginatedResult(
      items.map((item) => this.mapper.toPlanResponse(item)),
      total,
      query,
    );
  }

  public async listAdminPlans(query: ListPlansQuery): Promise<PaginatedResult<PlanResponse>> {
    const { items, total } = await this.planRepository.findPaginated(query);
    return createPaginatedResult(
      items.map((item) => this.mapper.toPlanResponse(item)),
      total,
      query,
    );
  }

  public async createPlan(
    input: CreatePlanRequest,
    actor: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<PlanResponse> {
    const exists = await this.planRepository.existsByCode(input.code);
    if (exists) {
      throw new ConflictException(`Billing plan with code "${input.code}" already exists.`);
    }

    const saved = await this.planRepository.createAndSave({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      target: input.target,
      interval: input.interval,
      amountMinor: input.amountMinor,
      currency: input.currency,
      vatRateBps: input.vatRateBps,
      isActive: input.isActive,
      providerPriceIds: input.providerPriceIds,
      features: input.features,
    });

    this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BILLING_PLAN_CREATED,
      targetType: 'plan',
      targetId: saved.id,
      correlationId,
      metadata: {
        code: saved.code,
        target: saved.target,
        interval: saved.interval,
        amountMinor: saved.amountMinor,
        currency: saved.currency,
      },
    });

    return this.mapper.toPlanResponse(saved);
  }

  public async updatePlan(
    id: number,
    input: UpdatePlanRequest,
    actor: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<PlanResponse> {
    const plan = await this.planRepository.findById(id);
    if (!plan) {
      throw new NotFoundException('Billing plan not found.');
    }

    if (input.name !== undefined) {
      plan.name = input.name;
    }
    if (input.description !== undefined) {
      plan.description = input.description;
    }
    if (input.amountMinor !== undefined) {
      plan.amountMinor = input.amountMinor;
    }
    if (input.vatRateBps !== undefined) {
      plan.vatRateBps = input.vatRateBps;
    }
    if (input.isActive !== undefined) {
      plan.isActive = input.isActive;
    }
    if (input.providerPriceIds !== undefined) {
      plan.providerPriceIds = input.providerPriceIds;
    }
    if (input.features !== undefined) {
      plan.features = input.features;
    }

    const saved = await this.planRepository.save(plan);

    this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BILLING_PLAN_UPDATED,
      targetType: 'plan',
      targetId: saved.id,
      correlationId,
      metadata: {
        code: saved.code,
        isActive: saved.isActive,
        amountMinor: saved.amountMinor,
        vatRateBps: saved.vatRateBps,
      },
    });

    return this.mapper.toPlanResponse(saved);
  }

  public async createSubscription(
    input: CreateSubscriptionRequest,
    actor: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<SubscriptionResponse> {
    const plan = await this.planRepository.findById(input.planId);
    if (!plan || !plan.isActive) {
      throw new NotFoundException('Active billing plan not found.');
    }

    const provider = input.provider ?? this.config.billingDefaultProvider;
    const gateway = this.gatewayRegistry.get(provider);

    const base = this.config.billingPublicBaseUrl.replace(/\/$/, '');
    const successUrl = input.successUrl ?? `${base}/billing/success`;
    const cancelUrl = input.cancelUrl ?? `${base}/billing/cancel`;

    const saved = await this.dataSource.transaction(async (manager) => {
      const created = await this.subscriptionRepository.createAndSave(
        {
          userId: actor.id,
          planId: plan.id,
          businessListingId: input.businessListingId ?? null,
          provider,
          status: SUBSCRIPTION_STATUS.PENDING,
          billingDetails: input.billingDetails ?? null,
        },
        manager,
      );

      const providerPriceId = plan.providerPriceIds[provider] ?? null;
      const checkout = await gateway.createCheckoutSession({
        subscriptionId: created.id,
        userId: actor.id,
        planCode: plan.code,
        planName: plan.name,
        providerPriceId,
        amountMinor: plan.amountMinor,
        currency: plan.currency,
        successUrl,
        cancelUrl,
      });

      created.providerCustomerId = checkout.providerCustomerId;
      created.providerSubscriptionId = checkout.providerSubscriptionId;
      created.checkoutUrl = checkout.checkoutUrl;

      const updated = await this.subscriptionRepository.save(created, manager);
      updated.plan = plan;
      return updated;
    });

    this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BILLING_SUBSCRIPTION_CREATED,
      targetType: 'subscription',
      targetId: saved.id,
      correlationId,
      metadata: {
        planId: plan.id,
        planCode: plan.code,
        provider,
        businessListingId: saved.businessListingId,
      },
    });

    return this.mapper.toSubscriptionResponse(saved);
  }

  public async listMySubscriptions(
    userId: number,
    query: ListSubscriptionsQuery,
  ): Promise<PaginatedResult<SubscriptionResponse>> {
    const { items, total } = await this.subscriptionRepository.findPaginated(query, { userId });
    return createPaginatedResult(
      items.map((item) => this.mapper.toSubscriptionResponse(item)),
      total,
      query,
    );
  }

  public async listAdminSubscriptions(
    query: ListSubscriptionsQuery,
  ): Promise<PaginatedResult<SubscriptionResponse>> {
    const { items, total } = await this.subscriptionRepository.findPaginated(query);
    return createPaginatedResult(
      items.map((item) => this.mapper.toSubscriptionResponse(item)),
      total,
      query,
    );
  }

  public async getSubscriptionById(id: number): Promise<SubscriptionResponse> {
    const subscription = await this.subscriptionRepository.findByIdWithPlan(id);
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }
    return this.mapper.toSubscriptionResponse(subscription);
  }

  public async cancelSubscription(
    id: number,
    input: CancelSubscriptionRequest,
    actor: AuthenticatedUser,
    correlationId: string | null,
  ): Promise<SubscriptionResponse> {
    const subscription = await this.subscriptionRepository.findByIdWithPlan(id);
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    const previousStatus = subscription.status;

    if (input.immediate || subscription.status === SUBSCRIPTION_STATUS.PENDING) {
      assertSubscriptionStatusTransition(subscription.status, SUBSCRIPTION_STATUS.CANCELED);
      subscription.status = SUBSCRIPTION_STATUS.CANCELED;
      subscription.cancelAtPeriodEnd = false;
      subscription.canceledAt = new Date();
    } else if (
      subscription.status === SUBSCRIPTION_STATUS.ACTIVE ||
      subscription.status === SUBSCRIPTION_STATUS.PAST_DUE
    ) {
      if (subscription.cancelAtPeriodEnd) {
        throw new ConflictException('Subscription is already scheduled to cancel at period end.');
      }
      subscription.cancelAtPeriodEnd = true;
      subscription.canceledAt = new Date();
    } else {
      assertSubscriptionStatusTransition(subscription.status, SUBSCRIPTION_STATUS.CANCELED);
    }

    if (subscription.providerSubscriptionId) {
      const gateway = this.gatewayRegistry.get(subscription.provider);
      await gateway.cancelSubscription({
        providerSubscriptionId: subscription.providerSubscriptionId,
        immediate: input.immediate,
      });
    }

    const saved = await this.subscriptionRepository.save(subscription);

    this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.BILLING_SUBSCRIPTION_CANCELED,
      targetType: 'subscription',
      targetId: saved.id,
      correlationId,
      metadata: {
        previousStatus,
        nextStatus: saved.status,
        immediate: input.immediate,
        cancelAtPeriodEnd: saved.cancelAtPeriodEnd,
        reason: input.reason ?? null,
      },
    });

    return this.mapper.toSubscriptionResponse(saved);
  }

  public async exportEFactura(id: number): Promise<EFacturaPayloadResponse> {
    const subscription = await this.subscriptionRepository.findByIdWithPlan(id);
    if (!subscription || !subscription.plan) {
      throw new NotFoundException('Subscription not found.');
    }

    if (
      subscription.status !== SUBSCRIPTION_STATUS.ACTIVE &&
      subscription.status !== SUBSCRIPTION_STATUS.CANCELED &&
      subscription.status !== SUBSCRIPTION_STATUS.EXPIRED
    ) {
      throw new BadRequestException(
        'e-Factura export is only available for activated or settled subscriptions.',
      );
    }

    const user = await this.userReadPort.findById(subscription.userId);
    const customerFallback = {
      displayName: user?.displayName ?? `User #${subscription.userId}`,
      email: user?.email ?? `user-${subscription.userId}@borsa.ro`,
    };

    return this.eFacturaMapper.toEFacturaPayload(subscription, subscription.plan, customerFallback);
  }

  public async listWebhookEvents(
    query: ListWebhookEventsQuery,
  ): Promise<PaginatedResult<PaymentWebhookEventResponse>> {
    const { items, total } = await this.webhookEventRepository.findPaginated(query);
    return createPaginatedResult(
      items.map((item) => this.mapper.toWebhookEventResponse(item)),
      total,
      query,
    );
  }

  private emitAudit(payload: AuditLogEventPayload): void {
    this.eventEmitter.emit(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
