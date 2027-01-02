import { z } from 'zod';
import {
  CONTENT_LOCALE,
  CONTENT_LOCALES,
  ContentLocaleSchema,
  DEFAULT_CONTENT_LOCALE,
  SlugSchema,
} from './content.schema.js';
import { LatitudeSchema, LongitudeSchema, QueryBooleanFlagSchema } from './directory.schema.js';
import { EVENT_CATEGORIES, EVENT_CATEGORY, EVENT_STATUS, EVENT_STATUSES } from './enums.js';
import { EntityIdParamSchema, EntityIdSchema } from './id-param.schema.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './pagination.schema.js';

export { EVENT_CATEGORIES, EVENT_CATEGORY, EVENT_STATUS, EVENT_STATUSES };

export const EventCategorySchema = z.enum(EVENT_CATEGORIES);
export type EventCategory = z.infer<typeof EventCategorySchema>;

export const EventStatusSchema = z.enum(EVENT_STATUSES);
export type EventStatus = z.infer<typeof EventStatusSchema>;

export const EventLocaleQuerySchema = z.strictObject({
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
});
export type EventLocaleQuery = z.infer<typeof EventLocaleQuerySchema>;

export const EventTranslationInputSchema = z.strictObject({
  locale: ContentLocaleSchema,
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().max(600).nullable().optional(),
  description: z.string().trim().min(10).max(50000),
  venueNote: z.string().trim().max(300).nullable().optional(),
});
export type EventTranslationInput = z.infer<typeof EventTranslationInputSchema>;

export const EventTranslationResponseSchema = z.strictObject({
  locale: ContentLocaleSchema,
  title: z.string(),
  summary: z.string().nullable(),
  description: z.string(),
  venueNote: z.string().nullable(),
});
export type EventTranslationResponse = z.infer<typeof EventTranslationResponseSchema>;

export const CreateEventRequestSchema = z
  .strictObject({
    slug: SlugSchema,
    category: EventCategorySchema,
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
    isAllDay: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    placeId: EntityIdSchema.nullable().optional(),
    venueName: z.string().trim().min(2).max(160).nullable().optional(),
    venueAddress: z.string().trim().min(2).max(255).nullable().optional(),
    latitude: LatitudeSchema.nullable().optional(),
    longitude: LongitudeSchema.nullable().optional(),
    ticketUrl: z.url().max(500).nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    translations: z
      .array(EventTranslationInputSchema)
      .min(1)
      .max(CONTENT_LOCALES.length)
      .refine(
        (items) => new Set(items.map((item) => item.locale)).size === items.length,
        'Duplicate locale entries in translations are not allowed',
      )
      .refine(
        (items) => items.some((item) => item.locale === CONTENT_LOCALE.RO),
        'Romanian (ro) translation is required',
      ),
  })
  .refine((data) => Date.parse(data.endsAt) >= Date.parse(data.startsAt), {
    message: 'endsAt must be greater than or equal to startsAt',
    path: ['endsAt'],
  })
  .refine(
    (data) =>
      (data.latitude === undefined && data.longitude === undefined) ||
      (data.latitude === null && data.longitude === null) ||
      (typeof data.latitude === 'number' && typeof data.longitude === 'number'),
    {
      message: 'latitude and longitude must be provided together',
      path: ['latitude'],
    },
  );
export type CreateEventRequest = z.infer<typeof CreateEventRequestSchema>;

export const UpdateEventRequestSchema = z
  .strictObject({
    slug: SlugSchema.optional(),
    category: EventCategorySchema.optional(),
    startsAt: z.iso.datetime().optional(),
    endsAt: z.iso.datetime().optional(),
    isAllDay: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    placeId: EntityIdSchema.nullable().optional(),
    venueName: z.string().trim().min(2).max(160).nullable().optional(),
    venueAddress: z.string().trim().min(2).max(255).nullable().optional(),
    latitude: LatitudeSchema.nullable().optional(),
    longitude: LongitudeSchema.nullable().optional(),
    ticketUrl: z.url().max(500).nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    translations: z
      .array(EventTranslationInputSchema)
      .min(1)
      .max(CONTENT_LOCALES.length)
      .refine(
        (items) => new Set(items.map((item) => item.locale)).size === items.length,
        'Duplicate locale entries in translations are not allowed',
      )
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update an event',
  })
  .refine(
    (data) =>
      data.startsAt === undefined ||
      data.endsAt === undefined ||
      Date.parse(data.endsAt) >= Date.parse(data.startsAt),
    {
      message: 'endsAt must be greater than or equal to startsAt',
      path: ['endsAt'],
    },
  )
  .refine(
    (data) => {
      const hasLat = data.latitude !== undefined;
      const hasLng = data.longitude !== undefined;
      if (!hasLat && !hasLng) {
        return true;
      }
      if (hasLat !== hasLng) {
        return false;
      }
      return (
        (data.latitude === null && data.longitude === null) ||
        (typeof data.latitude === 'number' && typeof data.longitude === 'number')
      );
    },
    {
      message: 'latitude and longitude must be updated together',
      path: ['latitude'],
    },
  );
export type UpdateEventRequest = z.infer<typeof UpdateEventRequestSchema>;

export const TransitionEventStatusRequestSchema = z.strictObject({
  status: EventStatusSchema,
});
export type TransitionEventStatusRequest = z.infer<typeof TransitionEventStatusRequestSchema>;

export const ListEventsQuerySchema = z
  .strictObject({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
    locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
    category: EventCategorySchema.optional(),
    status: EventStatusSchema.optional(),
    placeId: EntityIdParamSchema.optional(),
    isFeatured: QueryBooleanFlagSchema.optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
  })
  .refine(
    (query) =>
      query.from === undefined ||
      query.to === undefined ||
      Date.parse(query.to) >= Date.parse(query.from),
    {
      message: 'to must be greater than or equal to from',
      path: ['to'],
    },
  );
export type ListEventsQuery = z.infer<typeof ListEventsQuerySchema>;

export const ManageListEventsQuerySchema = z
  .strictObject({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
    locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
    category: EventCategorySchema.optional(),
    status: EventStatusSchema.optional(),
    placeId: EntityIdParamSchema.optional(),
    isFeatured: QueryBooleanFlagSchema.optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
    search: z.string().trim().min(1).max(120).optional(),
  })
  .refine(
    (query) =>
      query.from === undefined ||
      query.to === undefined ||
      Date.parse(query.to) >= Date.parse(query.from),
    {
      message: 'to must be greater than or equal to from',
      path: ['to'],
    },
  );
export type ManageListEventsQuery = z.infer<typeof ManageListEventsQuerySchema>;

export const ThisWeekendEventsQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  category: EventCategorySchema.optional(),
  referenceAt: z.iso.datetime().optional(),
});
export type ThisWeekendEventsQuery = z.infer<typeof ThisWeekendEventsQuerySchema>;

export const EventResponseSchema = z.strictObject({
  id: EntityIdSchema,
  slug: SlugSchema,
  category: EventCategorySchema,
  status: EventStatusSchema,
  organizerId: EntityIdSchema,
  placeId: EntityIdSchema.nullable(),
  coverMediaId: EntityIdSchema.nullable(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  isAllDay: z.boolean(),
  isFeatured: z.boolean(),
  venueName: z.string().nullable(),
  venueAddress: z.string().nullable(),
  latitude: LatitudeSchema.nullable(),
  longitude: LongitudeSchema.nullable(),
  ticketUrl: z.string().nullable(),
  publishedAt: z.iso.datetime().nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  archivedAt: z.iso.datetime().nullable(),
  requestedLocale: ContentLocaleSchema,
  resolvedLocale: ContentLocaleSchema,
  translation: EventTranslationResponseSchema,
  availableLocales: z.array(ContentLocaleSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type EventResponse = z.infer<typeof EventResponseSchema>;

export const DeleteEventResponseSchema = z.strictObject({
  deleted: z.literal(true),
  id: EntityIdSchema,
});
export type DeleteEventResponse = z.infer<typeof DeleteEventResponseSchema>;
