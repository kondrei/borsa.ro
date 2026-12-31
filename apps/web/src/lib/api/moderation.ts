import {
  AbuseReportResponseSchema,
  BusinessClaimResponseSchema,
  CommunityPostDetailResponseSchema,
  CreateModerationDecisionRequestSchema,
  IdParamSchema,
  ListAbuseReportsQuerySchema,
  ListBusinessClaimsQuerySchema,
  ListModerationQueueQuerySchema,
  ModerationDecisionResponseSchema,
  ReviewAbuseReportRequestSchema,
  ReviewBusinessClaimRequestSchema,
  type AbuseReportResponse,
  type BusinessClaimResponse,
  type CommunityPostDetailResponse,
  type CreateModerationDecisionRequest,
  type ListAbuseReportsQuery,
  type ListBusinessClaimsQuery,
  type ListModerationQueueQuery,
  type ModerationDecisionResponse,
  type PaginatedResult,
  type ReviewAbuseReportRequest,
  type ReviewBusinessClaimRequest,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch } from './client';

function resolveBffOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
}

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const PaginatedModerationQueueResponseSchema = z.strictObject({
  items: z.array(CommunityPostDetailResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedAbuseReportsResponseSchema = z.strictObject({
  items: z.array(AbuseReportResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedModerationClaimsResponseSchema = z.strictObject({
  items: z.array(BusinessClaimResponseSchema),
  meta: PaginationMetaSchema,
});

export const ModerationDecisionListResponseSchema = z.array(ModerationDecisionResponseSchema);

export async function fetchModerationQueue(
  query: Partial<ListModerationQueueQuery> = {},
): Promise<PaginatedResult<CommunityPostDetailResponse>> {
  const parsed = ListModerationQueueQuerySchema.parse(query);
  const result = await apiFetch<PaginatedResult<CommunityPostDetailResponse>>(
    '/api/moderation/queue',
    {
      method: 'GET',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      query: {
        page: parsed.page,
        limit: parsed.limit,
        kind: parsed.kind,
        status: parsed.status,
      },
      schema: PaginatedModerationQueueResponseSchema,
    },
  );
  return result.data;
}

export async function fetchPostModerationDecisions(
  postId: number,
): Promise<readonly ModerationDecisionResponse[]> {
  const parsedId = IdParamSchema.parse({ id: postId });
  const result = await apiFetch<ModerationDecisionResponse[]>(
    `/api/moderation/posts/${parsedId.id}/decisions`,
    {
      method: 'GET',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      schema: ModerationDecisionListResponseSchema,
    },
  );
  return result.data;
}

export async function submitModerationDecision(
  postId: number,
  payload: CreateModerationDecisionRequest,
): Promise<ModerationDecisionResponse> {
  const parsedId = IdParamSchema.parse({ id: postId });
  const validated = CreateModerationDecisionRequestSchema.parse(payload);
  const result = await apiFetch<ModerationDecisionResponse>(
    `/api/moderation/posts/${parsedId.id}/decisions`,
    {
      method: 'POST',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      body: validated,
      schema: ModerationDecisionResponseSchema,
    },
  );
  return result.data;
}

export async function fetchAbuseReports(
  query: Partial<ListAbuseReportsQuery> = {},
): Promise<PaginatedResult<AbuseReportResponse>> {
  const parsed = ListAbuseReportsQuerySchema.parse(query);
  const result = await apiFetch<PaginatedResult<AbuseReportResponse>>('/api/moderation/reports', {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    query: {
      page: parsed.page,
      limit: parsed.limit,
      status: parsed.status,
      targetType: parsed.targetType,
      reason: parsed.reason,
    },
    schema: PaginatedAbuseReportsResponseSchema,
  });
  return result.data;
}

export async function reviewAbuseReport(
  reportId: number,
  payload: ReviewAbuseReportRequest,
): Promise<AbuseReportResponse> {
  const parsedId = IdParamSchema.parse({ id: reportId });
  const validated = ReviewAbuseReportRequestSchema.parse(payload);
  const result = await apiFetch<AbuseReportResponse>(`/api/moderation/reports/${parsedId.id}`, {
    method: 'PATCH',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: AbuseReportResponseSchema,
  });
  return result.data;
}

export async function fetchModerationClaims(
  query: Partial<ListBusinessClaimsQuery> = {},
): Promise<PaginatedResult<BusinessClaimResponse>> {
  const parsed = ListBusinessClaimsQuerySchema.parse(query);
  const result = await apiFetch<PaginatedResult<BusinessClaimResponse>>('/api/moderation/claims', {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    query: {
      page: parsed.page,
      limit: parsed.limit,
      status: parsed.status,
      businessListingId: parsed.businessListingId,
    },
    schema: PaginatedModerationClaimsResponseSchema,
  });
  return result.data;
}

export async function reviewBusinessClaim(
  claimId: number,
  payload: ReviewBusinessClaimRequest,
): Promise<BusinessClaimResponse> {
  const parsedId = IdParamSchema.parse({ id: claimId });
  const validated = ReviewBusinessClaimRequestSchema.parse(payload);
  const result = await apiFetch<BusinessClaimResponse>(
    `/api/moderation/claims/${parsedId.id}/review`,
    {
      method: 'PATCH',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      body: validated,
      schema: BusinessClaimResponseSchema,
    },
  );
  return result.data;
}
