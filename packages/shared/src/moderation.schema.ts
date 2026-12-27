import { z } from 'zod';
import {
  COMMUNITY_POST_STATUS,
  CommunityPostKindSchema,
  CommunityPostStatusSchema,
} from './community.schema.js';
import { EntityIdParamSchema, EntityIdSchema } from './id-param.schema.js';
import { PaginationQuerySchema } from './pagination.schema.js';
import { UserRoleSchema } from './role.schema.js';

export const MODERATION_TARGET_TYPE = {
  COMMUNITY_POST: 'community_post',
} as const;

export const MODERATION_TARGET_TYPES = [MODERATION_TARGET_TYPE.COMMUNITY_POST] as const;

export type ModerationTargetType = (typeof MODERATION_TARGET_TYPES)[number];
export const ModerationTargetTypeSchema = z.enum(MODERATION_TARGET_TYPES);

export const MODERATION_DECISION_ACTION = {
  APPROVE: 'approve',
  REJECT: 'reject',
  FLAG: 'flag',
  ARCHIVE: 'archive',
  RESTORE: 'restore',
} as const;

export const MODERATION_DECISION_ACTIONS = [
  MODERATION_DECISION_ACTION.APPROVE,
  MODERATION_DECISION_ACTION.REJECT,
  MODERATION_DECISION_ACTION.FLAG,
  MODERATION_DECISION_ACTION.ARCHIVE,
  MODERATION_DECISION_ACTION.RESTORE,
] as const;

export type ModerationDecisionAction = (typeof MODERATION_DECISION_ACTIONS)[number];
export const ModerationDecisionActionSchema = z.enum(MODERATION_DECISION_ACTIONS);

export const ABUSE_REPORT_REASON = {
  SPAM: 'spam',
  HARASSMENT: 'harassment',
  MISINFORMATION: 'misinformation',
  INAPPROPRIATE: 'inappropriate',
  PRIVACY_VIOLATION: 'privacy_violation',
  SCAM: 'scam',
  OTHER: 'other',
} as const;

export const ABUSE_REPORT_REASONS = [
  ABUSE_REPORT_REASON.SPAM,
  ABUSE_REPORT_REASON.HARASSMENT,
  ABUSE_REPORT_REASON.MISINFORMATION,
  ABUSE_REPORT_REASON.INAPPROPRIATE,
  ABUSE_REPORT_REASON.PRIVACY_VIOLATION,
  ABUSE_REPORT_REASON.SCAM,
  ABUSE_REPORT_REASON.OTHER,
] as const;

export type AbuseReportReason = (typeof ABUSE_REPORT_REASONS)[number];
export const AbuseReportReasonSchema = z.enum(ABUSE_REPORT_REASONS);

export const ABUSE_REPORT_STATUS = {
  OPEN: 'open',
  UNDER_REVIEW: 'under_review',
  RESOLVED_ACTION_TAKEN: 'resolved_action_taken',
  DISMISSED: 'dismissed',
} as const;

export const ABUSE_REPORT_STATUSES = [
  ABUSE_REPORT_STATUS.OPEN,
  ABUSE_REPORT_STATUS.UNDER_REVIEW,
  ABUSE_REPORT_STATUS.RESOLVED_ACTION_TAKEN,
  ABUSE_REPORT_STATUS.DISMISSED,
] as const;

export type AbuseReportStatus = (typeof ABUSE_REPORT_STATUSES)[number];
export const AbuseReportStatusSchema = z.enum(ABUSE_REPORT_STATUSES);

export const CreateModerationDecisionRequestSchema = z.strictObject({
  action: ModerationDecisionActionSchema,
  reason: z.string().trim().min(3).max(1000).nullable().optional(),
});

export type CreateModerationDecisionRequest = z.infer<typeof CreateModerationDecisionRequestSchema>;

export const ModerationDecisionResponseSchema = z.strictObject({
  id: EntityIdSchema,
  targetType: ModerationTargetTypeSchema,
  targetId: EntityIdSchema,
  moderatorId: EntityIdSchema,
  action: ModerationDecisionActionSchema,
  previousStatus: CommunityPostStatusSchema,
  nextStatus: CommunityPostStatusSchema,
  reason: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export type ModerationDecisionResponse = z.infer<typeof ModerationDecisionResponseSchema>;

export const ListModerationQueueQuerySchema = PaginationQuerySchema.extend({
  kind: CommunityPostKindSchema.optional(),
  status: z.enum([COMMUNITY_POST_STATUS.PENDING_REVIEW, COMMUNITY_POST_STATUS.FLAGGED]).optional(),
});

export type ListModerationQueueQuery = z.infer<typeof ListModerationQueueQuerySchema>;

export const CreateAbuseReportRequestSchema = z.strictObject({
  targetType: ModerationTargetTypeSchema,
  targetId: EntityIdSchema,
  reason: AbuseReportReasonSchema,
  details: z.string().trim().min(5).max(1000).nullable().optional(),
});

export type CreateAbuseReportRequest = z.infer<typeof CreateAbuseReportRequestSchema>;

export const ReviewAbuseReportRequestSchema = z.strictObject({
  status: z.enum([
    ABUSE_REPORT_STATUS.UNDER_REVIEW,
    ABUSE_REPORT_STATUS.RESOLVED_ACTION_TAKEN,
    ABUSE_REPORT_STATUS.DISMISSED,
  ]),
  resolutionNote: z.string().trim().min(3).max(1000).nullable().optional(),
  flagTargetPost: z.boolean().default(false),
});

export type ReviewAbuseReportRequest = z.infer<typeof ReviewAbuseReportRequestSchema>;

export const ListAbuseReportsQuerySchema = PaginationQuerySchema.extend({
  status: AbuseReportStatusSchema.optional(),
  targetType: ModerationTargetTypeSchema.optional(),
  reason: AbuseReportReasonSchema.optional(),
});

export type ListAbuseReportsQuery = z.infer<typeof ListAbuseReportsQuerySchema>;

export const AbuseReportResponseSchema = z.strictObject({
  id: EntityIdSchema,
  targetType: ModerationTargetTypeSchema,
  targetId: EntityIdSchema,
  reporterId: EntityIdSchema.nullable(),
  reason: AbuseReportReasonSchema,
  details: z.string().nullable(),
  status: AbuseReportStatusSchema,
  reviewedById: EntityIdSchema.nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  resolutionNote: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type AbuseReportResponse = z.infer<typeof AbuseReportResponseSchema>;

export const ListAuditLogsQuerySchema = PaginationQuerySchema.extend({
  action: z.string().trim().min(1).max(80).optional(),
  actorId: EntityIdParamSchema.optional(),
  targetType: z.string().trim().min(1).max(32).optional(),
  targetId: EntityIdParamSchema.optional(),
});

export type ListAuditLogsQuery = z.infer<typeof ListAuditLogsQuerySchema>;

export const AuditLogResponseSchema = z.strictObject({
  id: EntityIdSchema,
  actorId: EntityIdSchema.nullable(),
  actorRole: UserRoleSchema.nullable(),
  action: z.string(),
  targetType: z.string(),
  targetId: EntityIdSchema.nullable(),
  correlationId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  occurredAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});

export type AuditLogResponse = z.infer<typeof AuditLogResponseSchema>;
