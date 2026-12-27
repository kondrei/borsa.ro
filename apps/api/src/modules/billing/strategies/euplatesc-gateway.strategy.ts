import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  PAYMENT_PROVIDER,
  SUBSCRIPTION_STATUS,
  type PaymentWebhookRequest,
  type SubscriptionStatus,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import type {
  CancelProviderSubscriptionInput,
  CreateCheckoutSessionInput,
  CreateCheckoutSessionResult,
  NormalizedWebhookEvent,
  PaymentGatewayPort,
  WebhookSignatureVerificationInput,
  WebhookSignatureVerificationResult,
} from '../../../common/ports/payment-gateway.port.js';
import { AppConfigService } from '../../../core/config/app-config.service.js';

function readHeader(
  headers: Readonly<Record<string, string | string[] | undefined>>,
  name: string,
): string | null {
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) {
      if (typeof value === 'string') {
        return value;
      }
      if (Array.isArray(value) && value[0]) {
        return value[0];
      }
    }
  }
  return null;
}

function safeCompareHex(expectedHex: string, providedHex: string): boolean {
  if (!/^[a-f0-9]+$/i.test(providedHex) || expectedHex.length !== providedHex.length) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(providedHex, 'hex');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

function mapEuPlatescEventTypeToStatus(
  eventType: string,
  explicitStatus?: SubscriptionStatus,
): SubscriptionStatus | null {
  if (explicitStatus) {
    return explicitStatus;
  }
  switch (eventType) {
    case 'payment.approved':
    case 'subscription.active':
      return SUBSCRIPTION_STATUS.ACTIVE;
    case 'payment.declined':
      return SUBSCRIPTION_STATUS.PAST_DUE;
    case 'payment.canceled':
    case 'subscription.canceled':
      return SUBSCRIPTION_STATUS.CANCELED;
    case 'subscription.expired':
      return SUBSCRIPTION_STATUS.EXPIRED;
    default:
      return null;
  }
}

@Injectable()
export class EuPlatescGatewayStrategy implements PaymentGatewayPort {
  public readonly provider = PAYMENT_PROVIDER.EUPLATESC;

  public constructor(private readonly config: AppConfigService) {}

  public verifyWebhookSignature(
    input: WebhookSignatureVerificationInput,
  ): WebhookSignatureVerificationResult {
    const secret = this.config.billingEuPlatescWebhookSecret;
    if (!secret) {
      return { valid: false, reason: 'EuPlatesc webhook secret is not configured.' };
    }

    const header = readHeader(input.headers, 'x-euplatesc-signature');
    if (!header) {
      return { valid: false, reason: 'Missing x-euplatesc-signature header.' };
    }

    const expected = createHmac('sha256', secret).update(input.rawBody).digest('hex');
    const matched = safeCompareHex(expected, header.trim());
    return matched
      ? { valid: true }
      : { valid: false, reason: 'Invalid x-euplatesc-signature digest.' };
  }

  public parseWebhookEvent(payload: PaymentWebhookRequest): NormalizedWebhookEvent {
    return {
      provider: this.provider,
      providerEventId: payload.eventId,
      eventType: payload.eventType,
      subscriptionId: payload.data.subscriptionId ?? null,
      providerSubscriptionId: payload.data.providerSubscriptionId ?? null,
      providerCustomerId: payload.data.providerCustomerId ?? null,
      nextStatus: mapEuPlatescEventTypeToStatus(payload.eventType, payload.data.status),
      currentPeriodStart: payload.data.currentPeriodStart
        ? new Date(payload.data.currentPeriodStart)
        : null,
      currentPeriodEnd: payload.data.currentPeriodEnd
        ? new Date(payload.data.currentPeriodEnd)
        : null,
      cancelAtPeriodEnd: payload.data.cancelAtPeriodEnd ?? null,
    };
  }

  public async createCheckoutSession(
    input: CreateCheckoutSessionInput,
  ): Promise<CreateCheckoutSessionResult> {
    const providerCustomerId = `eup_cust_${input.userId}`;
    const providerSubscriptionId = `sub_euplatesc_stub_${input.subscriptionId}`;
    const base = this.config.billingPublicBaseUrl.replace(/\/$/, '');
    const checkoutUrl = `${base}/billing/checkout/euplatesc/${providerSubscriptionId}?plan=${encodeURIComponent(input.planCode)}`;

    return {
      providerCustomerId,
      providerSubscriptionId,
      checkoutUrl,
    };
  }

  public async cancelSubscription(_input: CancelProviderSubscriptionInput): Promise<void> {
    // Stub adapter: real EuPlatesc API cancellation is wired once monetization is enabled.
  }
}
