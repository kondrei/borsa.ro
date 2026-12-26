import { z } from 'zod';
import {
  CONDITION_KIND,
  CONDITION_KINDS,
  CONDITION_SEVERITIES,
  CONDITION_SEVERITY,
  CONDITION_SOURCE,
  CONDITION_SOURCES,
} from './enums.js';
import { EntityIdSchema } from './id-param.schema.js';

export {
  CONDITION_KIND,
  CONDITION_KINDS,
  CONDITION_SEVERITIES,
  CONDITION_SEVERITY,
  CONDITION_SOURCE,
  CONDITION_SOURCES,
};

export const ConditionKindSchema = z.enum(CONDITION_KINDS);
export type ConditionKind = z.infer<typeof ConditionKindSchema>;

export const ConditionSeveritySchema = z.enum(CONDITION_SEVERITIES);
export type ConditionSeverity = z.infer<typeof ConditionSeveritySchema>;

export const ConditionSourceSchema = z.enum(CONDITION_SOURCES);
export type ConditionSource = z.infer<typeof ConditionSourceSchema>;

export const ConditionKindParamSchema = z.strictObject({
  kind: ConditionKindSchema,
});
export type ConditionKindParam = z.infer<typeof ConditionKindParamSchema>;

export const ConditionPayloadSchema = z.strictObject({
  temperatureC: z.number().min(-60).max(60).nullable().optional(),
  feelsLikeC: z.number().min(-70).max(65).nullable().optional(),
  windKph: z.number().min(0).max(300).nullable().optional(),
  precipitationMm: z.number().min(0).max(500).nullable().optional(),
  snowDepthCm: z.number().min(0).max(1000).nullable().optional(),
  slopesOpen: z.number().int().min(0).max(100).nullable().optional(),
  slopesTotal: z.number().int().min(0).max(100).nullable().optional(),
  roadOpen: z.boolean().nullable().optional(),
  chainsRequired: z.boolean().nullable().optional(),
  visibilityMeters: z.number().int().min(0).max(50000).nullable().optional(),
  conditionCode: z.string().trim().min(1).max(64).nullable().optional(),
  advisoryNote: z.string().trim().max(500).nullable().optional(),
});
export type ConditionPayload = z.infer<typeof ConditionPayloadSchema>;

export const OverrideConditionRequestSchema = z.strictObject({
  severity: ConditionSeveritySchema,
  summaryRo: z.string().trim().min(3).max(500),
  summaryEn: z.string().trim().min(3).max(500).nullable().optional(),
  summaryIt: z.string().trim().min(3).max(500).nullable().optional(),
  payload: ConditionPayloadSchema,
  overrideReason: z.string().trim().min(3).max(500),
  ttlSeconds: z.number().int().min(60).max(604800).default(3600),
});
export type OverrideConditionRequest = z.infer<typeof OverrideConditionRequestSchema>;

export const RefreshConditionsRequestSchema = z.strictObject({
  kinds: z
    .array(ConditionKindSchema)
    .min(1)
    .max(CONDITION_KINDS.length)
    .refine((items) => new Set(items).size === items.length, 'Duplicate kinds are not allowed')
    .optional(),
});
export type RefreshConditionsRequest = z.infer<typeof RefreshConditionsRequestSchema>;

export const ConditionSnapshotResponseSchema = z.strictObject({
  id: EntityIdSchema,
  kind: ConditionKindSchema,
  severity: ConditionSeveritySchema,
  source: ConditionSourceSchema,
  summaryRo: z.string(),
  summaryEn: z.string().nullable(),
  summaryIt: z.string().nullable(),
  payload: ConditionPayloadSchema,
  fetchedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  isStale: z.boolean(),
  isManualOverride: z.boolean(),
  overrideReason: z.string().nullable(),
  overriddenByUserId: EntityIdSchema.nullable(),
  lastError: z.string().nullable(),
  updatedAt: z.iso.datetime(),
});
export type ConditionSnapshotResponse = z.infer<typeof ConditionSnapshotResponseSchema>;

export const ConditionOverviewResponseSchema = z.strictObject({
  timezone: z.literal('Europe/Bucharest'),
  generatedAt: z.iso.datetime(),
  items: z.array(ConditionSnapshotResponseSchema),
});
export type ConditionOverviewResponse = z.infer<typeof ConditionOverviewResponseSchema>;
