import { z } from 'zod';
import { EntityIdSchema } from './id-param.schema.js';
import { PaginationQuerySchema } from './pagination.schema.js';

export const PAYMENT_PROVIDER = {
  STRIPE: 'stripe',
  NETOPIA: 'netopia',
  EUPLATESC: 'euplatesc',
} as const;

export const PAYMENT_PROVIDERS = [
  PAYMENT_PROVIDER.STRIPE,
  PAYMENT_PROVIDER.NETOPIA,
  PAYMENT_PROVIDER.EUPLATESC,
] as const;

export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];
export const PaymentProviderSchema = z.enum(PAYMENT_PROVIDERS);

export const BILLING_INTERVAL = {
  MONTH: 'month',
  YEAR: 'year',
  ONE_TIME: 'one_time',
} as const;

export const BILLING_INTERVALS = [
  BILLING_INTERVAL.MONTH,
  BILLING_INTERVAL.YEAR,
  BILLING_INTERVAL.ONE_TIME,
] as const;

export type BillingInterval = (typeof BILLING_INTERVALS)[number];
export const BillingIntervalSchema = z.enum(BILLING_INTERVALS);

export const BILLING_CURRENCY = {
  RON: 'RON',
  EUR: 'EUR',
} as const;

export const BILLING_CURRENCIES = [BILLING_CURRENCY.RON, BILLING_CURRENCY.EUR] as const;

export type BillingCurrency = (typeof BILLING_CURRENCIES)[number];
export const BillingCurrencySchema = z.enum(BILLING_CURRENCIES);

export const PLAN_TARGET = {
  BUSINESS_FEATURED: 'business_featured',
  SMALL_AD_PACK: 'small_ad_pack',
  SUPPORTER: 'supporter',
} as const;

export const PLAN_TARGETS = [
  PLAN_TARGET.BUSINESS_FEATURED,
  PLAN_TARGET.SMALL_AD_PACK,
  PLAN_TARGET.SUPPORTER,
] as const;

export type PlanTarget = (typeof PLAN_TARGETS)[number];
export const PlanTargetSchema = z.enum(PLAN_TARGETS);

export const SUBSCRIPTION_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  CANCELED: 'canceled',
  EXPIRED: 'expired',
} as const;

export const SUBSCRIPTION_STATUSES = [
  SUBSCRIPTION_STATUS.PENDING,
  SUBSCRIPTION_STATUS.ACTIVE,
  SUBSCRIPTION_STATUS.PAST_DUE,
  SUBSCRIPTION_STATUS.CANCELED,
  SUBSCRIPTION_STATUS.EXPIRED,
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];
export const SubscriptionStatusSchema = z.enum(SUBSCRIPTION_STATUSES);

export const WEBHOOK_EVENT_STATUS = {
  RECEIVED: 'received',
  PROCESSED: 'processed',
  IGNORED: 'ignored',
  FAILED: 'failed',
} as const;

export const WEBHOOK_EVENT_STATUSES = [
  WEBHOOK_EVENT_STATUS.RECEIVED,
  WEBHOOK_EVENT_STATUS.PROCESSED,
  WEBHOOK_EVENT_STATUS.IGNORED,
  WEBHOOK_EVENT_STATUS.FAILED,
] as const;

export type WebhookEventStatus = (typeof WEBHOOK_EVENT_STATUSES)[number];
export const WebhookEventStatusSchema = z.enum(WEBHOOK_EVENT_STATUSES);

export const PLAN_CODE_REGEX = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

export const ProviderPriceIdsSchema = z.strictObject({
  stripe: z.string().trim().min(1).max(128).optional(),
  netopia: z.string().trim().min(1).max(128).optional(),
  euplatesc: z.string().trim().min(1).max(128).optional(),
});

export type ProviderPriceIds = z.infer<typeof ProviderPriceIdsSchema>;

export const PlanFeaturesSchema = z.strictObject({
  featuredListing: z.boolean().optional(),
  extraSmallAdsPerMonth: z.number().int().min(0).max(100).optional(),
  prioritySupport: z.boolean().optional(),
  supporterBadge: z.boolean().optional(),
});

export type PlanFeatures = z.infer<typeof PlanFeaturesSchema>;

export const BillingCustomerDetailsSchema = z.strictObject({
  legalName: z.string().trim().min(2).max(160),
  cui: z.string().trim().min(2).max(32).nullable().optional(),
  regCom: z.string().trim().min(2).max(40).nullable().optional(),
  address: z.string().trim().min(4).max(240),
  city: z.string().trim().min(2).max(100),
  county: z.string().trim().min(2).max(100),
  countryCode: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, 'Country code must be an uppercase ISO-3166 alpha-2 code')
    .default('RO'),
  email: z.email().max(255).nullable().optional(),
});

export type BillingCustomerDetails = z.infer<typeof BillingCustomerDetailsSchema>;

export const CreatePlanRequestSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(PLAN_CODE_REGEX, 'Plan code must be lowercase snake_case alphanumeric'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(1000).nullable().optional(),
  target: PlanTargetSchema,
  interval: BillingIntervalSchema,
  amountMinor: z.number().int().min(0).max(100_000_000),
  currency: BillingCurrencySchema.default(BILLING_CURRENCY.RON),
  vatRateBps: z.number().int().min(0).max(10000).default(1900),
  isActive: z.boolean().default(true),
  providerPriceIds: ProviderPriceIdsSchema.default({}),
  features: PlanFeaturesSchema.default({}),
});

export type CreatePlanRequest = z.infer<typeof CreatePlanRequestSchema>;

export const UpdatePlanRequestSchema = z.strictObject({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(2).max(1000).nullable().optional(),
  amountMinor: z.number().int().min(0).max(100_000_000).optional(),
  vatRateBps: z.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
  providerPriceIds: ProviderPriceIdsSchema.optional(),
  features: PlanFeaturesSchema.optional(),
});

export type UpdatePlanRequest = z.infer<typeof UpdatePlanRequestSchema>;

export const ListPlansQuerySchema = PaginationQuerySchema.extend({
  target: PlanTargetSchema.optional(),
  interval: BillingIntervalSchema.optional(),
  currency: BillingCurrencySchema.optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((value): boolean => value === 'true')
    .optional(),
});

export type ListPlansQuery = z.infer<typeof ListPlansQuerySchema>;

export const PlanResponseSchema = z.strictObject({
  id: EntityIdSchema,
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  target: PlanTargetSchema,
  interval: BillingIntervalSchema,
  amountMinor: z.number().int().nonnegative(),
  currency: BillingCurrencySchema,
  vatRateBps: z.number().int().min(0).max(10000),
  isActive: z.boolean(),
  providerPriceIds: ProviderPriceIdsSchema,
  features: PlanFeaturesSchema,
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type PlanResponse = z.infer<typeof PlanResponseSchema>;

export const CreateSubscriptionRequestSchema = z.strictObject({
  planId: EntityIdSchema,
  provider: PaymentProviderSchema.optional(),
  businessListingId: EntityIdSchema.nullable().optional(),
  billingDetails: BillingCustomerDetailsSchema.nullable().optional(),
  successUrl: z.url().max(500).optional(),
  cancelUrl: z.url().max(500).optional(),
});

export type CreateSubscriptionRequest = z.infer<typeof CreateSubscriptionRequestSchema>;

export const CancelSubscriptionRequestSchema = z.strictObject({
  immediate: z.boolean().default(false),
  reason: z.string().trim().min(3).max(500).nullable().optional(),
});

export type CancelSubscriptionRequest = z.infer<typeof CancelSubscriptionRequestSchema>;

export const ListSubscriptionsQuerySchema = PaginationQuerySchema.extend({
  status: SubscriptionStatusSchema.optional(),
  provider: PaymentProviderSchema.optional(),
  userId: z.coerce.number().int().positive().optional(),
  planId: z.coerce.number().int().positive().optional(),
});

export type ListSubscriptionsQuery = z.infer<typeof ListSubscriptionsQuerySchema>;

export const SubscriptionResponseSchema = z.strictObject({
  id: EntityIdSchema,
  userId: EntityIdSchema,
  planId: EntityIdSchema,
  planCode: z.string().nullable(),
  planName: z.string().nullable(),
  businessListingId: EntityIdSchema.nullable(),
  provider: PaymentProviderSchema,
  providerCustomerId: z.string().nullable(),
  providerSubscriptionId: z.string().nullable(),
  checkoutUrl: z.url().nullable(),
  status: SubscriptionStatusSchema,
  currentPeriodStart: z.iso.datetime().nullable(),
  currentPeriodEnd: z.iso.datetime().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  canceledAt: z.iso.datetime().nullable(),
  billingDetails: BillingCustomerDetailsSchema.nullable(),
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type SubscriptionResponse = z.infer<typeof SubscriptionResponseSchema>;

export const PaymentProviderParamSchema = z.strictObject({
  provider: PaymentProviderSchema,
});

export type PaymentProviderParam = z.infer<typeof PaymentProviderParamSchema>;

export const WebhookEventDataSchema = z.strictObject({
  subscriptionId: EntityIdSchema.optional(),
  providerSubscriptionId: z.string().trim().min(1).max(128).optional(),
  providerCustomerId: z.string().trim().min(1).max(128).optional(),
  status: SubscriptionStatusSchema.optional(),
  currentPeriodStart: z.iso.datetime().optional(),
  currentPeriodEnd: z.iso.datetime().optional(),
  cancelAtPeriodEnd: z.boolean().optional(),
  amountMinor: z.number().int().nonnegative().optional(),
  currency: BillingCurrencySchema.optional(),
});

export type WebhookEventData = z.infer<typeof WebhookEventDataSchema>;

export const PaymentWebhookRequestSchema = z.strictObject({
  eventId: z.string().trim().min(4).max(128),
  eventType: z.string().trim().min(2).max(80),
  occurredAt: z.iso.datetime().optional(),
  data: WebhookEventDataSchema,
});

export type PaymentWebhookRequest = z.infer<typeof PaymentWebhookRequestSchema>;

export const WebhookAckResponseSchema = z.strictObject({
  received: z.literal(true),
  duplicate: z.boolean(),
  status: WebhookEventStatusSchema,
  provider: PaymentProviderSchema,
  providerEventId: z.string(),
});

export type WebhookAckResponse = z.infer<typeof WebhookAckResponseSchema>;

export const ListWebhookEventsQuerySchema = PaginationQuerySchema.extend({
  provider: PaymentProviderSchema.optional(),
  status: WebhookEventStatusSchema.optional(),
});

export type ListWebhookEventsQuery = z.infer<typeof ListWebhookEventsQuerySchema>;

export const PaymentWebhookEventResponseSchema = z.strictObject({
  id: EntityIdSchema,
  provider: PaymentProviderSchema,
  providerEventId: z.string(),
  eventType: z.string(),
  signatureVerified: z.boolean(),
  payloadHash: z.string(),
  status: WebhookEventStatusSchema,
  subscriptionId: EntityIdSchema.nullable(),
  processedAt: z.iso.datetime().nullable(),
  errorMessage: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export type PaymentWebhookEventResponse = z.infer<typeof PaymentWebhookEventResponseSchema>;

export const EFacturaPartySchema = z.strictObject({
  legalName: z.string(),
  cui: z.string().nullable(),
  regCom: z.string().nullable(),
  address: z.string(),
  city: z.string(),
  county: z.string(),
  countryCode: z.string(),
  iban: z.string().nullable().optional(),
  bankName: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
});

export type EFacturaParty = z.infer<typeof EFacturaPartySchema>;

export const EFacturaLineItemSchema = z.strictObject({
  lineNumber: z.number().int().positive(),
  itemCode: z.string(),
  description: z.string(),
  quantity: z.number().int().positive(),
  unitCode: z.string(),
  unitPriceNetMinor: z.number().int().nonnegative(),
  lineNetMinor: z.number().int().nonnegative(),
  vatRatePercent: z.number().min(0).max(100),
  vatAmountMinor: z.number().int().nonnegative(),
  lineGrossMinor: z.number().int().nonnegative(),
});

export type EFacturaLineItem = z.infer<typeof EFacturaLineItemSchema>;

export const EFacturaPayloadResponseSchema = z.strictObject({
  standard: z.literal('RO_CIUS_UBL_2_1'),
  invoiceNumber: z.string(),
  issueDate: z.iso.date(),
  dueDate: z.iso.date(),
  currency: BillingCurrencySchema,
  subscriptionId: EntityIdSchema,
  provider: PaymentProviderSchema,
  supplier: EFacturaPartySchema,
  customer: EFacturaPartySchema,
  lines: z.array(EFacturaLineItemSchema).min(1),
  totals: z.strictObject({
    netMinor: z.number().int().nonnegative(),
    vatMinor: z.number().int().nonnegative(),
    grossMinor: z.number().int().nonnegative(),
  }),
});

export type EFacturaPayloadResponse = z.infer<typeof EFacturaPayloadResponseSchema>;
