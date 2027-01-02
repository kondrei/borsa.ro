import { z } from 'zod';
import {
  CONTENT_LOCALES,
  ContentLocaleSchema,
  DEFAULT_CONTENT_LOCALE,
  SlugSchema,
} from './content.schema.js';
import {
  BUSINESS_CLAIM_STATUS,
  BUSINESS_CLAIM_STATUSES,
  BUSINESS_STATUS,
  BUSINESS_STATUSES,
  BUSINESS_TYPE,
  BUSINESS_TYPES,
  PLACE_CATEGORIES,
  PLACE_CATEGORY,
} from './enums.js';
import { EntityIdParamSchema, EntityIdSchema } from './id-param.schema.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './pagination.schema.js';

export {
  BUSINESS_CLAIM_STATUS,
  BUSINESS_CLAIM_STATUSES,
  BUSINESS_STATUS,
  BUSINESS_STATUSES,
  BUSINESS_TYPE,
  BUSINESS_TYPES,
  PLACE_CATEGORIES,
  PLACE_CATEGORY,
};

export const PlaceCategorySchema = z.enum(PLACE_CATEGORIES);
export type PlaceCategory = z.infer<typeof PlaceCategorySchema>;

export const BusinessTypeSchema = z.enum(BUSINESS_TYPES);
export type BusinessType = z.infer<typeof BusinessTypeSchema>;

export const BusinessStatusSchema = z.enum(BUSINESS_STATUSES);
export type BusinessStatus = z.infer<typeof BusinessStatusSchema>;

export const BusinessClaimStatusSchema = z.enum(BUSINESS_CLAIM_STATUSES);
export type BusinessClaimStatus = z.infer<typeof BusinessClaimStatusSchema>;

export const LatitudeSchema = z.number().min(-90).max(90);
export const LongitudeSchema = z.number().min(-180).max(180);

export const QueryBooleanFlagSchema = z.enum(['true', 'false']);
export type QueryBooleanFlag = z.infer<typeof QueryBooleanFlagSchema>;

export const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const OpeningHoursTimeRangeSchema = z
  .strictObject({
    open: z.string().regex(TIME_24H_REGEX, 'Time must be in HH:MM 24-hour format'),
    close: z.string().regex(TIME_24H_REGEX, 'Time must be in HH:MM 24-hour format'),
  })
  .refine((range) => range.open < range.close, {
    message: 'Opening time must be earlier than closing time',
  });
export type OpeningHoursTimeRange = z.infer<typeof OpeningHoursTimeRangeSchema>;

export const DayOpeningHoursSchema = z
  .strictObject({
    closed: z.boolean().default(false),
    open24h: z.boolean().default(false),
    ranges: z.array(OpeningHoursTimeRangeSchema).max(4).default([]),
  })
  .refine((day) => !(day.closed && day.open24h), {
    message: 'A day cannot be both closed and open 24h',
  })
  .refine((day) => !(day.closed && day.ranges.length > 0), {
    message: 'Closed days must not define time ranges',
  })
  .refine((day) => !(day.open24h && day.ranges.length > 0), {
    message: '24h days must not define time ranges',
  });
export type DayOpeningHours = z.infer<typeof DayOpeningHoursSchema>;

export const OpeningHoursSchema = z.strictObject({
  mon: DayOpeningHoursSchema.optional(),
  tue: DayOpeningHoursSchema.optional(),
  wed: DayOpeningHoursSchema.optional(),
  thu: DayOpeningHoursSchema.optional(),
  fri: DayOpeningHoursSchema.optional(),
  sat: DayOpeningHoursSchema.optional(),
  sun: DayOpeningHoursSchema.optional(),
  note: z.string().trim().max(300).nullable().optional(),
});
export type OpeningHours = z.infer<typeof OpeningHoursSchema>;

const boundingBoxRefinement = (data: {
  readonly minLat?: number | undefined;
  readonly maxLat?: number | undefined;
  readonly minLng?: number | undefined;
  readonly maxLng?: number | undefined;
}): boolean => {
  const provided = [data.minLat, data.maxLat, data.minLng, data.maxLng].filter(
    (value) => value !== undefined,
  );
  return provided.length === 0 || provided.length === 4;
};

const boundingBoxOrderRefinement = (data: {
  readonly minLat?: number | undefined;
  readonly maxLat?: number | undefined;
  readonly minLng?: number | undefined;
  readonly maxLng?: number | undefined;
}): boolean => {
  if (
    data.minLat === undefined ||
    data.maxLat === undefined ||
    data.minLng === undefined ||
    data.maxLng === undefined
  ) {
    return true;
  }
  return data.minLat <= data.maxLat && data.minLng <= data.maxLng;
};

export const DirectoryLocaleQuerySchema = z.strictObject({
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
});
export type DirectoryLocaleQuery = z.infer<typeof DirectoryLocaleQuerySchema>;

// --- Places ---

export const CreatePlaceRequestSchema = z
  .strictObject({
    slug: SlugSchema,
    category: PlaceCategorySchema,
    nameRo: z.string().trim().min(2).max(160),
    nameEn: z.string().trim().min(2).max(160).nullable().optional(),
    nameIt: z.string().trim().min(2).max(160).nullable().optional(),
    descriptionRo: z.string().trim().max(5000).nullable().optional(),
    descriptionEn: z.string().trim().max(5000).nullable().optional(),
    descriptionIt: z.string().trim().max(5000).nullable().optional(),
    address: z.string().trim().max(255).nullable().optional(),
    latitude: LatitudeSchema,
    longitude: LongitudeSchema,
    elevationMeters: z.number().int().min(-500).max(9000).nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    isPublished: z.boolean().default(true),
  })
  .meta({
    example: {
      slug: 'cascada-cailor',
      category: 'trail',
      nameRo: 'Cascada Cailor',
      nameEn: 'Horses Waterfall',
      latitude: 47.5881,
      longitude: 24.8126,
      elevationMeters: 1300,
      isPublished: true,
    },
  });
export type CreatePlaceRequest = z.infer<typeof CreatePlaceRequestSchema>;

export const UpdatePlaceRequestSchema = z
  .strictObject({
    slug: SlugSchema.optional(),
    category: PlaceCategorySchema.optional(),
    nameRo: z.string().trim().min(2).max(160).optional(),
    nameEn: z.string().trim().min(2).max(160).nullable().optional(),
    nameIt: z.string().trim().min(2).max(160).nullable().optional(),
    descriptionRo: z.string().trim().max(5000).nullable().optional(),
    descriptionEn: z.string().trim().max(5000).nullable().optional(),
    descriptionIt: z.string().trim().max(5000).nullable().optional(),
    address: z.string().trim().max(255).nullable().optional(),
    latitude: LatitudeSchema.optional(),
    longitude: LongitudeSchema.optional(),
    elevationMeters: z.number().int().min(-500).max(9000).nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update a place',
  });
export type UpdatePlaceRequest = z.infer<typeof UpdatePlaceRequestSchema>;

export const ListPlacesQuerySchema = z
  .strictObject({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
    locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
    category: PlaceCategorySchema.optional(),
    minLat: z.coerce.number().min(-90).max(90).optional(),
    maxLat: z.coerce.number().min(-90).max(90).optional(),
    minLng: z.coerce.number().min(-180).max(180).optional(),
    maxLng: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine(boundingBoxRefinement, {
    message: 'Bounding box requires all four parameters: minLat, maxLat, minLng, maxLng',
  })
  .refine(boundingBoxOrderRefinement, {
    message: 'Bounding box requires minLat <= maxLat and minLng <= maxLng',
  });
export type ListPlacesQuery = z.infer<typeof ListPlacesQuerySchema>;

export const ManageListPlacesQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  category: PlaceCategorySchema.optional(),
  isPublished: QueryBooleanFlagSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type ManageListPlacesQuery = z.infer<typeof ManageListPlacesQuerySchema>;

export const PlaceResponseSchema = z.strictObject({
  id: EntityIdSchema,
  slug: SlugSchema,
  category: PlaceCategorySchema,
  requestedLocale: ContentLocaleSchema,
  resolvedLocale: ContentLocaleSchema,
  isFallbackLocale: z.boolean(),
  name: z.string(),
  description: z.string().nullable(),
  nameRo: z.string(),
  nameEn: z.string().nullable(),
  nameIt: z.string().nullable(),
  descriptionRo: z.string().nullable(),
  descriptionEn: z.string().nullable(),
  descriptionIt: z.string().nullable(),
  address: z.string().nullable(),
  latitude: LatitudeSchema,
  longitude: LongitudeSchema,
  elevationMeters: z.number().int().nullable(),
  coverMediaId: EntityIdSchema.nullable(),
  isPublished: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type PlaceResponse = z.infer<typeof PlaceResponseSchema>;

export const DeleteDirectoryResourceResponseSchema = z.strictObject({
  deleted: z.literal(true),
  id: EntityIdSchema,
});
export type DeleteDirectoryResourceResponse = z.infer<typeof DeleteDirectoryResourceResponseSchema>;

// --- Business Listings ---

export const BusinessTranslationInputSchema = z.strictObject({
  locale: ContentLocaleSchema,
  name: z.string().trim().min(2).max(200),
  shortDescription: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().min(1).max(20000),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});
export type BusinessTranslationInput = z.infer<typeof BusinessTranslationInputSchema>;

export const BusinessTranslationResponseSchema = z.strictObject({
  id: EntityIdSchema,
  locale: ContentLocaleSchema,
  name: z.string(),
  shortDescription: z.string().nullable(),
  description: z.string(),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type BusinessTranslationResponse = z.infer<typeof BusinessTranslationResponseSchema>;

const coordinatesPairRefinement = (data: {
  readonly latitude?: number | null | undefined;
  readonly longitude?: number | null | undefined;
}): boolean => {
  const latProvided = data.latitude !== undefined && data.latitude !== null;
  const lngProvided = data.longitude !== undefined && data.longitude !== null;
  if (data.latitude === undefined && data.longitude === undefined) {
    return true;
  }
  return latProvided === lngProvided;
};

export const CreateBusinessListingRequestSchema = z
  .strictObject({
    slug: SlugSchema,
    businessType: BusinessTypeSchema,
    ownerId: EntityIdSchema.nullable().optional(),
    placeId: EntityIdSchema.nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    email: z.email().max(255).nullable().optional(),
    websiteUrl: z.url().max(512).nullable().optional(),
    address: z.string().trim().min(3).max(255),
    latitude: LatitudeSchema.nullable().optional(),
    longitude: LongitudeSchema.nullable().optional(),
    openingHours: OpeningHoursSchema.nullable().optional(),
    priceTier: z.number().int().min(1).max(4).nullable().optional(),
    isFeatured: z.boolean().default(false),
    isVerified: z.boolean().default(false),
    translations: z.array(BusinessTranslationInputSchema).min(1).max(CONTENT_LOCALES.length),
  })
  .refine(coordinatesPairRefinement, {
    message: 'latitude and longitude must be provided together or both omitted/null',
  })
  .refine(
    (data) => {
      const locales = data.translations.map((item) => item.locale);
      return new Set(locales).size === locales.length;
    },
    { message: 'Duplicate translation locales are not allowed' },
  )
  .refine((data) => data.translations.some((item) => item.locale === DEFAULT_CONTENT_LOCALE), {
    message: 'A default Romanian ("ro") translation is required',
  })
  .meta({
    example: {
      slug: 'pensiunea-rodna-borsa',
      businessType: 'accommodation',
      address: 'Str. Victoriei 42, Borșa, Maramureș',
      latitude: 47.6542,
      longitude: 24.6634,
      priceTier: 2,
      isFeatured: false,
      translations: [
        {
          locale: 'ro',
          name: 'Pensiunea Rodna',
          shortDescription: 'Cazare tradițională aproape de pârtie.',
          description: 'Pensiune familială cu vedere spre Munții Rodnei.',
        },
      ],
    },
  });
export type CreateBusinessListingRequest = z.infer<typeof CreateBusinessListingRequestSchema>;

export const UpdateBusinessListingRequestSchema = z
  .strictObject({
    slug: SlugSchema.optional(),
    businessType: BusinessTypeSchema.optional(),
    placeId: EntityIdSchema.nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    email: z.email().max(255).nullable().optional(),
    websiteUrl: z.url().max(512).nullable().optional(),
    address: z.string().trim().min(3).max(255).optional(),
    latitude: LatitudeSchema.nullable().optional(),
    longitude: LongitudeSchema.nullable().optional(),
    openingHours: OpeningHoursSchema.nullable().optional(),
    priceTier: z.number().int().min(1).max(4).nullable().optional(),
    translations: z
      .array(BusinessTranslationInputSchema)
      .min(1)
      .max(CONTENT_LOCALES.length)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update a business listing',
  })
  .refine(coordinatesPairRefinement, {
    message: 'latitude and longitude must be updated together',
  })
  .refine(
    (data) => {
      if (!data.translations) {
        return true;
      }
      const locales = data.translations.map((item) => item.locale);
      return new Set(locales).size === locales.length;
    },
    { message: 'Duplicate translation locales are not allowed' },
  );
export type UpdateBusinessListingRequest = z.infer<typeof UpdateBusinessListingRequestSchema>;

export const ModerateBusinessListingRequestSchema = z
  .strictObject({
    isFeatured: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    ownerId: EntityIdSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one moderation field must be provided',
  });
export type ModerateBusinessListingRequest = z.infer<typeof ModerateBusinessListingRequestSchema>;

export const TransitionBusinessStatusRequestSchema = z
  .strictObject({
    status: BusinessStatusSchema,
  })
  .meta({
    example: {
      status: 'published',
    },
  });
export type TransitionBusinessStatusRequest = z.infer<typeof TransitionBusinessStatusRequestSchema>;

export const ListBusinessesQuerySchema = z
  .strictObject({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
    locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
    businessType: BusinessTypeSchema.optional(),
    placeId: EntityIdParamSchema.optional(),
    isFeatured: QueryBooleanFlagSchema.optional(),
    isVerified: QueryBooleanFlagSchema.optional(),
    minLat: z.coerce.number().min(-90).max(90).optional(),
    maxLat: z.coerce.number().min(-90).max(90).optional(),
    minLng: z.coerce.number().min(-180).max(180).optional(),
    maxLng: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine(boundingBoxRefinement, {
    message: 'Bounding box requires all four parameters: minLat, maxLat, minLng, maxLng',
  })
  .refine(boundingBoxOrderRefinement, {
    message: 'Bounding box requires minLat <= maxLat and minLng <= maxLng',
  });
export type ListBusinessesQuery = z.infer<typeof ListBusinessesQuerySchema>;

export const ManageListBusinessesQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  status: BusinessStatusSchema.optional(),
  businessType: BusinessTypeSchema.optional(),
  placeId: EntityIdParamSchema.optional(),
  isFeatured: QueryBooleanFlagSchema.optional(),
  isVerified: QueryBooleanFlagSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type ManageListBusinessesQuery = z.infer<typeof ManageListBusinessesQuerySchema>;

export const BusinessListingResponseSchema = z.strictObject({
  id: EntityIdSchema,
  slug: SlugSchema,
  status: BusinessStatusSchema,
  businessType: BusinessTypeSchema,
  ownerId: EntityIdSchema.nullable(),
  place: PlaceResponseSchema.nullable(),
  coverMediaId: EntityIdSchema.nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  address: z.string(),
  latitude: LatitudeSchema.nullable(),
  longitude: LongitudeSchema.nullable(),
  openingHours: OpeningHoursSchema.nullable(),
  priceTier: z.number().int().min(1).max(4).nullable(),
  isFeatured: z.boolean(),
  isVerified: z.boolean(),
  requestedLocale: ContentLocaleSchema,
  resolvedLocale: ContentLocaleSchema,
  isFallbackLocale: z.boolean(),
  availableLocales: z.array(ContentLocaleSchema),
  translation: BusinessTranslationResponseSchema,
  publishedAt: z.iso.datetime().nullable(),
  archivedAt: z.iso.datetime().nullable(),
  version: z.number().int().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type BusinessListingResponse = z.infer<typeof BusinessListingResponseSchema>;

// --- Business Claim Requests ---

export const CreateBusinessClaimRequestSchema = z
  .strictObject({
    businessListingId: EntityIdSchema,
    evidenceNote: z.string().trim().min(10).max(2000),
    evidenceMediaId: EntityIdSchema.nullable().optional(),
  })
  .meta({
    example: {
      businessListingId: 1,
      evidenceNote: 'Sunt administratorul Pensiunii Rodna, CUI RO12345678.',
      evidenceMediaId: null,
    },
  });
export type CreateBusinessClaimRequest = z.infer<typeof CreateBusinessClaimRequestSchema>;

export const ReviewBusinessClaimRequestSchema = z
  .strictObject({
    decision: z.enum([BUSINESS_CLAIM_STATUS.APPROVED, BUSINESS_CLAIM_STATUS.REJECTED]),
    reviewNote: z.string().trim().max(500).nullable().optional(),
  })
  .meta({
    example: {
      decision: 'approved',
      reviewNote: 'Verified CUI registration and contact ownership.',
    },
  });
export type ReviewBusinessClaimRequest = z.infer<typeof ReviewBusinessClaimRequestSchema>;

export const ListBusinessClaimsQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  status: BusinessClaimStatusSchema.optional(),
  businessListingId: EntityIdParamSchema.optional(),
});
export type ListBusinessClaimsQuery = z.infer<typeof ListBusinessClaimsQuerySchema>;

export const BusinessClaimResponseSchema = z.strictObject({
  id: EntityIdSchema,
  businessListingId: EntityIdSchema,
  claimantUserId: EntityIdSchema,
  status: BusinessClaimStatusSchema,
  evidenceNote: z.string(),
  evidenceMediaId: EntityIdSchema.nullable(),
  reviewedByUserId: EntityIdSchema.nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  reviewNote: z.string().nullable(),
  version: z.number().int().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type BusinessClaimResponse = z.infer<typeof BusinessClaimResponseSchema>;
