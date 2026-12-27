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

function mapStripeEventTypeToStatus(
  eventType: string,
  explicitStatus?: SubscriptionStatus,
): SubscriptionStatus | null {
  if (explicitStatus) {
    return explicitStatus;
  }
  switch (eventType) {
    case 'checkout.session.completed':
    case 'invoice.paid':
    case 'customer.subscription.activated':
      return SUBSCRIPTION_STATUS.ACTIVE;
    case 'invoice.payment_failed':
      return SUBSCRIPTION_STATUS.PAST_DUE;
    case 'customer.subscription.deleted':
    case 'customer.subscription.canceled':
      return SUBSCRIPTION_STATUS.CANCELED;
    case 'customer.subscription.expired':
      return SUBSCRIPTION_STATUS.EXPIRED;
    default:
      return null;
  }
}

@Injectable()
export class StripeGatewayStrategy implements PaymentGatewayPort {
  public readonly provider = PAYMENT_PROVIDER.STRIPE;

  public constructor(private readonly config: AppConfigService) {}

  public verifyWebhookSignature(
    input: WebhookSignatureVerificationInput,
  ): WebhookSignatureVerificationResult {
    const secret = this.config.billingStripeWebhookSecret;
    if (!secret) {
      return { valid: false, reason: 'Stripe webhook secret is not configured.' };
    }

    const header = readHeader(input.headers, 'stripe-signature');
    if (!header) {
      return { valid: false, reason: 'Missing stripe-signature header.' };
    }

    let timestamp: string | null = null;
    const signatures: string[] = [];

    for (const part of header.split(',')) {
      const [rawKey, rawValue] = part.split('=');
      const key = rawKey?.trim();
      const value = rawValue?.trim();
      if (!key || !value) {
        continue;
      }
      if (key === 't') {
        timestamp = value;
      } else if (key === 'v1') {
        signatures.push(value);
      }
    }

    if (!timestamp || signatures.length === 0 || !/^\d+$/.test(timestamp)) {
      return { valid: false, reason: 'Malformed stripe-signature header.' };
    }

    const parsedTimestamp = Number.parseInt(timestamp, 10);
    const nowSeconds = Math.floor((input.now ?? new Date()).getTime() / 1000);
    if (Math.abs(nowSeconds - parsedTimestamp) > this.config.billingWebhookToleranceSeconds) {
      return { valid: false, reason: 'Stripe webhook signature timestamp outside tolerance.' };
    }

    const signedPayload = `${timestamp}.${input.rawBody.toString('utf8')}`;
    const expected = createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');

    const matched = signatures.some((sig) => safeCompareHex(expected, sig));
    return matched ? { valid: true } : { valid: false, reason: 'Invalid stripe-signature digest.' };
  }

  public parseWebhookEvent(payload: PaymentWebhookRequest): NormalizedWebhookEvent {
    return {
      provider: this.provider,
      providerEventId: payload.eventId,
      eventType: payload.eventType,
      subscriptionId: payload.data.subscriptionId ?? null,
      providerSubscriptionId: payload.data.providerSubscriptionId ?? null,
      providerCustomerId: payload.data.providerCustomerId ?? null,
      nextStatus: mapStripeEventTypeToStatus(payload.eventType, payload.data.status),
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
    const providerCustomerId = `cus_stub_${input.userId}`;
    const providerSubscriptionId = `sub_stripe_stub_${input.subscriptionId}`;
    const base = this.config.billingPublicBaseUrl.replace(/\/$/, '');
    const checkoutUrl = `${base}/billing/checkout/stripe/${providerSubscriptionId}?plan=${encodeURIComponent(input.planCode)}`;

    return {
      providerCustomerId,
      providerSubscriptionId,
      checkoutUrl,
    };
  }

  public async cancelSubscription(_input: CancelProviderSubscriptionInput): Promise<void> {
    // Stub adapter: real Stripe SDK cancellation is wired once monetization is enabled.
  }
}
