import type {
  BillingCurrency,
  PaymentProvider,
  PaymentWebhookRequest,
  SubscriptionStatus,
} from '@borsa/shared';

export const PAYMENT_GATEWAY_STRATEGIES = Symbol('PAYMENT_GATEWAY_STRATEGIES');

export interface CreateCheckoutSessionInput {
  readonly subscriptionId: number;
  readonly userId: number;
  readonly planCode: string;
  readonly planName: string;
  readonly providerPriceId: string | null;
  readonly amountMinor: number;
  readonly currency: BillingCurrency;
  readonly successUrl: string;
  readonly cancelUrl: string;
}

export interface CreateCheckoutSessionResult {
  readonly providerCustomerId: string;
  readonly providerSubscriptionId: string;
  readonly checkoutUrl: string;
}

export interface CancelProviderSubscriptionInput {
  readonly providerSubscriptionId: string;
  readonly immediate: boolean;
}

export interface WebhookSignatureVerificationInput {
  readonly rawBody: Buffer;
  readonly headers: Readonly<Record<string, string | string[] | undefined>>;
  readonly now?: Date;
}

export interface WebhookSignatureVerificationResult {
  readonly valid: boolean;
  readonly reason?: string;
}

export interface NormalizedWebhookEvent {
  readonly provider: PaymentProvider;
  readonly providerEventId: string;
  readonly eventType: string;
  readonly subscriptionId: number | null;
  readonly providerSubscriptionId: string | null;
  readonly providerCustomerId: string | null;
  readonly nextStatus: SubscriptionStatus | null;
  readonly currentPeriodStart: Date | null;
  readonly currentPeriodEnd: Date | null;
  readonly cancelAtPeriodEnd: boolean | null;
}

export interface PaymentGatewayPort {
  readonly provider: PaymentProvider;
  verifyWebhookSignature(
    input: WebhookSignatureVerificationInput,
  ): WebhookSignatureVerificationResult;
  parseWebhookEvent(payload: PaymentWebhookRequest): NormalizedWebhookEvent;
  createCheckoutSession(input: CreateCheckoutSessionInput): Promise<CreateCheckoutSessionResult>;
  cancelSubscription(input: CancelProviderSubscriptionInput): Promise<void>;
}
