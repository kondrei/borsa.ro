import { z } from 'zod';
import { ContentLocaleSchema, DEFAULT_CONTENT_LOCALE } from './content.schema.js';
import {
  MAIL_PROVIDER,
  MAIL_PROVIDERS,
  NEWSLETTER_CONSENT_SOURCE,
  NEWSLETTER_CONSENT_SOURCES,
  NEWSLETTER_TOPIC,
  NEWSLETTER_TOPICS,
  SUBSCRIBER_STATUS,
  SUBSCRIBER_STATUSES,
} from './enums.js';
import { EntityIdSchema } from './id-param.schema.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './pagination.schema.js';

export {
  MAIL_PROVIDER,
  MAIL_PROVIDERS,
  NEWSLETTER_CONSENT_SOURCE,
  NEWSLETTER_CONSENT_SOURCES,
  NEWSLETTER_TOPIC,
  NEWSLETTER_TOPICS,
  SUBSCRIBER_STATUS,
  SUBSCRIBER_STATUSES,
};

export const MailProviderSchema = z.enum(MAIL_PROVIDERS);
export type MailProvider = z.infer<typeof MailProviderSchema>;

export const SubscriberStatusSchema = z.enum(SUBSCRIBER_STATUSES);
export type SubscriberStatus = z.infer<typeof SubscriberStatusSchema>;

export const NewsletterTopicSchema = z.enum(NEWSLETTER_TOPICS);
export type NewsletterTopic = z.infer<typeof NewsletterTopicSchema>;

export const NewsletterConsentSourceSchema = z.enum(NEWSLETTER_CONSENT_SOURCES);
export type NewsletterConsentSource = z.infer<typeof NewsletterConsentSourceSchema>;

const NewsletterTokenSchema = z.string().trim().min(16).max(256);

const TopicsArraySchema = z
  .array(NewsletterTopicSchema)
  .min(1)
  .max(NEWSLETTER_TOPICS.length)
  .refine(
    (topics) => new Set(topics).size === topics.length,
    'Duplicate newsletter topics are not allowed',
  );

export const SubscribeNewsletterRequestSchema = z.strictObject({
  email: z.email().trim().max(320),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  consentSource: NewsletterConsentSourceSchema,
  consentAccepted: z.literal(true),
  topics: TopicsArraySchema.optional(),
});
export type SubscribeNewsletterRequest = z.infer<typeof SubscribeNewsletterRequestSchema>;

export const ConfirmNewsletterRequestSchema = z.strictObject({
  token: NewsletterTokenSchema,
});
export type ConfirmNewsletterRequest = z.infer<typeof ConfirmNewsletterRequestSchema>;

export const UnsubscribeNewsletterRequestSchema = z.strictObject({
  token: NewsletterTokenSchema,
});
export type UnsubscribeNewsletterRequest = z.infer<typeof UnsubscribeNewsletterRequestSchema>;

export const UnsubscribeNewsletterQuerySchema = z.strictObject({
  token: NewsletterTokenSchema,
});
export type UnsubscribeNewsletterQuery = z.infer<typeof UnsubscribeNewsletterQuerySchema>;

export const NewsletterPreferenceInputSchema = z.strictObject({
  topic: NewsletterTopicSchema,
  enabled: z.boolean(),
});
export type NewsletterPreferenceInput = z.infer<typeof NewsletterPreferenceInputSchema>;

export const UpdateNewsletterPreferencesRequestSchema = z.strictObject({
  token: NewsletterTokenSchema,
  locale: ContentLocaleSchema.optional(),
  preferences: z
    .array(NewsletterPreferenceInputSchema)
    .min(1)
    .max(NEWSLETTER_TOPICS.length)
    .refine(
      (items) => new Set(items.map((item) => item.topic)).size === items.length,
      'Duplicate newsletter topics are not allowed',
    ),
});
export type UpdateNewsletterPreferencesRequest = z.infer<
  typeof UpdateNewsletterPreferencesRequestSchema
>;

export const ListSubscribersQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  status: SubscriberStatusSchema.optional(),
  topic: NewsletterTopicSchema.optional(),
  locale: ContentLocaleSchema.optional(),
});
export type ListSubscribersQuery = z.infer<typeof ListSubscribersQuerySchema>;

export const NewsletterPreferenceResponseSchema = z.strictObject({
  topic: NewsletterTopicSchema,
  enabled: z.boolean(),
});
export type NewsletterPreferenceResponse = z.infer<typeof NewsletterPreferenceResponseSchema>;

export const SubscriberResponseSchema = z.strictObject({
  id: EntityIdSchema,
  email: z.email(),
  locale: ContentLocaleSchema,
  status: SubscriberStatusSchema,
  consentSource: NewsletterConsentSourceSchema,
  consentGivenAt: z.iso.datetime(),
  confirmedAt: z.iso.datetime().nullable(),
  unsubscribedAt: z.iso.datetime().nullable(),
  preferences: z.array(NewsletterPreferenceResponseSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SubscriberResponse = z.infer<typeof SubscriberResponseSchema>;

export const NewsletterActionResponseSchema = z.strictObject({
  status: SubscriberStatusSchema,
  message: z.string(),
  subscriber: SubscriberResponseSchema.optional(),
});
export type NewsletterActionResponse = z.infer<typeof NewsletterActionResponseSchema>;
