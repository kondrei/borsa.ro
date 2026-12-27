import { createHash } from 'node:crypto';
import {
  SUBSCRIPTION_STATUS,
  WEBHOOK_EVENT_STATUS,
  type PaymentProvider,
  type PaymentWebhookRequest,
  type WebhookAckResponse,
} from '@borsa/shared';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, QueryFailedError } from 'typeorm';
import { DOMAIN_EVENT, type AuditLogEventPayload } from '../../common/events/domain-events.js';
import { PaymentWebhookEventRepository } from './repositories/payment-webhook-event.repository.js';
import { SubscriptionRepository } from './repositories/subscription.repository.js';
import { PaymentGatewayRegistry } from './strategies/payment-gateway.registry.js';
import { canTransitionSubscriptionStatus } from './subscription-state-machine.js';

function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError = error.driverError as { code?: unknown } | undefined;
  return driverError?.code === '23505';
}

@Injectable()
export class BillingWebhooksService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly webhookEventRepository: PaymentWebhookEventRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly gatewayRegistry: PaymentGatewayRegistry,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async handleWebhook(input: {
    readonly provider: PaymentProvider;
    readonly payload: PaymentWebhookRequest;
    readonly rawBody: Buffer;
    readonly headers: Readonly<Record<string, string | string[] | undefined>>;
    readonly correlationId: string | null;
  }): Promise<WebhookAckResponse> {
    const gateway = this.gatewayRegistry.get(input.provider);

    const verification = gateway.verifyWebhookSignature({
      rawBody: input.rawBody,
      headers: input.headers,
    });

    if (!verification.valid) {
      throw new UnauthorizedException(verification.reason ?? 'Invalid webhook signature.');
    }

    const normalized = gateway.parseWebhookEvent(input.payload);
    const payloadHash = createHash('sha256').update(input.rawBody).digest('hex');

    const existing = await this.webhookEventRepository.findByProviderEventId(
      input.provider,
      normalized.providerEventId,
    );
    if (existing) {
      return {
        received: true,
        duplicate: true,
        status: existing.status,
        provider: input.provider,
        providerEventId: normalized.providerEventId,
      };
    }

    try {
      const outcome = await this.dataSource.transaction(async (manager) => {
        const ledgerEvent = await this.webhookEventRepository.createAndSave(
          {
            provider: input.provider,
            providerEventId: normalized.providerEventId,
            eventType: normalized.eventType,
            signatureVerified: true,
            payloadHash,
            payload: input.payload as unknown as Record<string, unknown>,
            status: WEBHOOK_EVENT_STATUS.RECEIVED,
          },
          manager,
        );

        let subscription = normalized.subscriptionId
          ? await this.subscriptionRepository.findByIdWithPlan(normalized.subscriptionId, manager)
          : null;

        if (!subscription && normalized.providerSubscriptionId) {
          subscription = await this.subscriptionRepository.findByProviderSubscriptionId(
            input.provider,
            normalized.providerSubscriptionId,
            manager,
          );
        }

        if (!subscription || !normalized.nextStatus) {
          ledgerEvent.status = WEBHOOK_EVENT_STATUS.IGNORED;
          ledgerEvent.subscriptionId = subscription?.id ?? null;
          ledgerEvent.processedAt = new Date();
          await this.webhookEventRepository.save(ledgerEvent, manager);
          return {
            status: ledgerEvent.status,
            subscriptionId: subscription?.id ?? null,
            previousStatus: subscription?.status ?? null,
            nextStatus: subscription?.status ?? null,
          };
        }

        const previousStatus = subscription.status;
        if (subscription.status !== normalized.nextStatus) {
          if (!canTransitionSubscriptionStatus(subscription.status, normalized.nextStatus)) {
            ledgerEvent.status = WEBHOOK_EVENT_STATUS.IGNORED;
            ledgerEvent.subscriptionId = subscription.id;
            ledgerEvent.processedAt = new Date();
            ledgerEvent.errorMessage = `Ignored out-of-order transition "${subscription.status}" -> "${normalized.nextStatus}".`;
            await this.webhookEventRepository.save(ledgerEvent, manager);
            return {
              status: ledgerEvent.status,
              subscriptionId: subscription.id,
              previousStatus,
              nextStatus: subscription.status,
            };
          }

          subscription.status = normalized.nextStatus;
          if (normalized.nextStatus === SUBSCRIPTION_STATUS.CANCELED && !subscription.canceledAt) {
            subscription.canceledAt = new Date();
          }
        }

        if (normalized.providerCustomerId) {
          subscription.providerCustomerId = normalized.providerCustomerId;
        }
        if (normalized.providerSubscriptionId && !subscription.providerSubscriptionId) {
          subscription.providerSubscriptionId = normalized.providerSubscriptionId;
        }
        if (normalized.currentPeriodStart) {
          subscription.currentPeriodStart = normalized.currentPeriodStart;
        }
        if (normalized.currentPeriodEnd) {
          subscription.currentPeriodEnd = normalized.currentPeriodEnd;
        }
        if (normalized.cancelAtPeriodEnd !== null) {
          subscription.cancelAtPeriodEnd = normalized.cancelAtPeriodEnd;
        }

        await this.subscriptionRepository.save(subscription, manager);

        ledgerEvent.status = WEBHOOK_EVENT_STATUS.PROCESSED;
        ledgerEvent.subscriptionId = subscription.id;
        ledgerEvent.processedAt = new Date();
        await this.webhookEventRepository.save(ledgerEvent, manager);

        return {
          status: ledgerEvent.status,
          subscriptionId: subscription.id,
          previousStatus,
          nextStatus: subscription.status,
        };
      });

      this.emitAudit({
        actorId: null,
        actorRole: null,
        action: DOMAIN_EVENT.BILLING_WEBHOOK_PROCESSED,
        targetType: 'subscription',
        targetId: outcome.subscriptionId,
        correlationId: input.correlationId,
        metadata: {
          provider: input.provider,
          providerEventId: normalized.providerEventId,
          eventType: normalized.eventType,
          webhookStatus: outcome.status,
          previousStatus: outcome.previousStatus,
          nextStatus: outcome.nextStatus,
        },
      });

      return {
        received: true,
        duplicate: false,
        status: outcome.status,
        provider: input.provider,
        providerEventId: normalized.providerEventId,
      };
    } catch (error) {
      if (isUniqueViolation(error)) {
        const concurrent = await this.webhookEventRepository.findByProviderEventId(
          input.provider,
          normalized.providerEventId,
        );
        return {
          received: true,
          duplicate: true,
          status: concurrent?.status ?? WEBHOOK_EVENT_STATUS.PROCESSED,
          provider: input.provider,
          providerEventId: normalized.providerEventId,
        };
      }
      throw error;
    }
  }

  private emitAudit(payload: AuditLogEventPayload): void {
    this.eventEmitter.emit(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
