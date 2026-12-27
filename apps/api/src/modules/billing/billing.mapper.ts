import type {
  PaymentWebhookEventResponse,
  PlanResponse,
  SubscriptionResponse,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import type { PaymentWebhookEventEntity } from './entities/payment-webhook-event.entity.js';
import type { PlanEntity } from './entities/plan.entity.js';
import type { SubscriptionEntity } from './entities/subscription.entity.js';

@Injectable()
export class BillingMapper {
  public toPlanResponse(entity: PlanEntity): PlanResponse {
    return {
      id: entity.id,
      code: entity.code,
      name: entity.name,
      description: entity.description,
      target: entity.target,
      interval: entity.interval,
      amountMinor: entity.amountMinor,
      currency: entity.currency,
      vatRateBps: entity.vatRateBps,
      isActive: entity.isActive,
      providerPriceIds: entity.providerPriceIds,
      features: entity.features,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toSubscriptionResponse(entity: SubscriptionEntity): SubscriptionResponse {
    return {
      id: entity.id,
      userId: entity.userId,
      planId: entity.planId,
      planCode: entity.plan ? entity.plan.code : null,
      planName: entity.plan ? entity.plan.name : null,
      businessListingId: entity.businessListingId,
      provider: entity.provider,
      providerCustomerId: entity.providerCustomerId,
      providerSubscriptionId: entity.providerSubscriptionId,
      checkoutUrl: entity.checkoutUrl,
      status: entity.status,
      currentPeriodStart: entity.currentPeriodStart
        ? entity.currentPeriodStart.toISOString()
        : null,
      currentPeriodEnd: entity.currentPeriodEnd ? entity.currentPeriodEnd.toISOString() : null,
      cancelAtPeriodEnd: entity.cancelAtPeriodEnd,
      canceledAt: entity.canceledAt ? entity.canceledAt.toISOString() : null,
      billingDetails: entity.billingDetails,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toWebhookEventResponse(entity: PaymentWebhookEventEntity): PaymentWebhookEventResponse {
    return {
      id: entity.id,
      provider: entity.provider,
      providerEventId: entity.providerEventId,
      eventType: entity.eventType,
      signatureVerified: entity.signatureVerified,
      payloadHash: entity.payloadHash,
      status: entity.status,
      subscriptionId: entity.subscriptionId,
      processedAt: entity.processedAt ? entity.processedAt.toISOString() : null,
      errorMessage: entity.errorMessage,
      createdAt: entity.createdAt.toISOString(),
    };
  }
}
