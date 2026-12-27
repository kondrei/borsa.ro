import { z } from 'zod';
import { EntityIdSchema } from './id-param.schema.js';
import { PaginationQuerySchema } from './pagination.schema.js';

export const COMMUNITY_POST_KIND = {
  SMALL_AD: 'small_ad',
  MEMORIAL: 'memorial',
  LOST_FOUND: 'lost_found',
} as const;

export const COMMUNITY_POST_KINDS = [
  COMMUNITY_POST_KIND.SMALL_AD,
  COMMUNITY_POST_KIND.MEMORIAL,
  COMMUNITY_POST_KIND.LOST_FOUND,
] as const;

export type CommunityPostKind = (typeof COMMUNITY_POST_KINDS)[number];
export const CommunityPostKindSchema = z.enum(COMMUNITY_POST_KINDS);

export const COMMUNITY_POST_STATUS = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  PUBLISHED: 'published',
  REJECTED: 'rejected',
  FLAGGED: 'flagged',
  ARCHIVED: 'archived',
} as const;

export const COMMUNITY_POST_STATUSES = [
  COMMUNITY_POST_STATUS.DRAFT,
  COMMUNITY_POST_STATUS.PENDING_REVIEW,
  COMMUNITY_POST_STATUS.PUBLISHED,
  COMMUNITY_POST_STATUS.REJECTED,
  COMMUNITY_POST_STATUS.FLAGGED,
  COMMUNITY_POST_STATUS.ARCHIVED,
] as const;

export type CommunityPostStatus = (typeof COMMUNITY_POST_STATUSES)[number];
export const CommunityPostStatusSchema = z.enum(COMMUNITY_POST_STATUSES);

export const MemorialConsentInputSchema = z.strictObject({
  familyContactName: z.string().trim().min(2).max(120),
  familyRelationship: z.string().trim().min(2).max(80),
  familyContactPhone: z.string().trim().min(6).max(32).nullable().optional(),
  consentConfirmed: z.literal(true),
  notes: z.string().trim().max(500).nullable().optional(),
});

export type MemorialConsentInput = z.infer<typeof MemorialConsentInputSchema>;

export const MemorialConsentResponseSchema = z.strictObject({
  familyContactName: z.string(),
  familyRelationship: z.string(),
  familyContactPhone: z.string().nullable(),
  consentConfirmed: z.literal(true),
  notes: z.string().nullable(),
  recordedAt: z.iso.datetime(),
});

export type MemorialConsentResponse = z.infer<typeof MemorialConsentResponseSchema>;

export const CommunityPostContactInputSchema = z.strictObject({
  contactName: z.string().trim().min(2).max(120).nullable().optional(),
  contactPhone: z.string().trim().min(6).max(32).nullable().optional(),
  contactEmail: z.email().max(255).nullable().optional(),
});

export type CommunityPostContactInput = z.infer<typeof CommunityPostContactInputSchema>;

export const CreateCommunityPostRequestSchema = z.strictObject({
  kind: CommunityPostKindSchema,
  title: z.string().trim().min(4).max(200),
  body: z.string().trim().min(10).max(5000),
  priceRon: z.number().int().min(0).max(10_000_000).nullable().optional(),
  locationLabel: z.string().trim().min(2).max(160).nullable().optional(),
  mediaAssetId: EntityIdSchema.nullable().optional(),
  contact: CommunityPostContactInputSchema.nullable().optional(),
  memorialConsent: MemorialConsentInputSchema.nullable().optional(),
  submitForReview: z.boolean().default(false),
});

export type CreateCommunityPostRequest = z.infer<typeof CreateCommunityPostRequestSchema>;

export const UpdateCommunityPostRequestSchema = z.strictObject({
  title: z.string().trim().min(4).max(200).optional(),
  body: z.string().trim().min(10).max(5000).optional(),
  priceRon: z.number().int().min(0).max(10_000_000).nullable().optional(),
  locationLabel: z.string().trim().min(2).max(160).nullable().optional(),
  mediaAssetId: EntityIdSchema.nullable().optional(),
  contact: CommunityPostContactInputSchema.nullable().optional(),
  memorialConsent: MemorialConsentInputSchema.nullable().optional(),
});

export type UpdateCommunityPostRequest = z.infer<typeof UpdateCommunityPostRequestSchema>;

export const ListCommunityPostsQuerySchema = PaginationQuerySchema.extend({
  kind: CommunityPostKindSchema.optional(),
});

export type ListCommunityPostsQuery = z.infer<typeof ListCommunityPostsQuerySchema>;

export const ListMyCommunityPostsQuerySchema = PaginationQuerySchema.extend({
  kind: CommunityPostKindSchema.optional(),
  status: CommunityPostStatusSchema.optional(),
});

export type ListMyCommunityPostsQuery = z.infer<typeof ListMyCommunityPostsQuerySchema>;

export const CommunityPostPublicResponseSchema = z.strictObject({
  id: EntityIdSchema,
  kind: CommunityPostKindSchema,
  status: CommunityPostStatusSchema,
  title: z.string(),
  body: z.string(),
  priceRon: z.number().int().nullable(),
  locationLabel: z.string().nullable(),
  mediaAssetId: EntityIdSchema.nullable(),
  hasContactInfo: z.boolean(),
  publishedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type CommunityPostPublicResponse = z.infer<typeof CommunityPostPublicResponseSchema>;

export const CommunityPostDetailResponseSchema = z.strictObject({
  id: EntityIdSchema,
  authorId: EntityIdSchema,
  kind: CommunityPostKindSchema,
  status: CommunityPostStatusSchema,
  title: z.string(),
  body: z.string(),
  priceRon: z.number().int().nullable(),
  locationLabel: z.string().nullable(),
  mediaAssetId: EntityIdSchema.nullable(),
  contactName: z.string().nullable(),
  contactPhone: z.string().nullable(),
  contactEmail: z.string().nullable(),
  memorialConsent: MemorialConsentResponseSchema.nullable(),
  submittedAt: z.iso.datetime().nullable(),
  publishedAt: z.iso.datetime().nullable(),
  version: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type CommunityPostDetailResponse = z.infer<typeof CommunityPostDetailResponseSchema>;

export const DeleteCommunityPostResponseSchema = z.strictObject({
  deleted: z.literal(true),
  id: EntityIdSchema,
});

export type DeleteCommunityPostResponse = z.infer<typeof DeleteCommunityPostResponseSchema>;
