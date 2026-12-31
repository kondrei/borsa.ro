import {
  AbuseReportResponseSchema,
  CommunityPostDetailResponseSchema,
  CommunityPostPublicResponseSchema,
  CreateAbuseReportRequestSchema,
  CreateCommunityPostRequestSchema,
  DeleteCommunityPostResponseSchema,
  IdParamSchema,
  ListCommunityPostsQuerySchema,
  ListMyCommunityPostsQuerySchema,
  UpdateCommunityPostRequestSchema,
  type AbuseReportResponse,
  type CommunityPostDetailResponse,
  type CommunityPostPublicResponse,
  type CreateAbuseReportRequest,
  type CreateCommunityPostRequest,
  type DeleteCommunityPostResponse,
  type ListCommunityPostsQuery,
  type ListMyCommunityPostsQuery,
  type PaginatedResult,
  type UpdateCommunityPostRequest,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

export const COMMUNITY_REVALIDATE_SECONDS = 60;

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const PaginatedCommunityPublicResponseSchema = z.strictObject({
  items: z.array(CommunityPostPublicResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedCommunityDetailResponseSchema = z.strictObject({
  items: z.array(CommunityPostDetailResponseSchema),
  meta: PaginationMetaSchema,
});

export interface CommunityFetchOptions {
  readonly baseUrl?: string | undefined;
  readonly timeoutMs?: number | undefined;
  readonly requestId?: string | undefined;
  readonly noStore?: boolean | undefined;
}

export type CommunityPostLookupResult =
  | {
      readonly status: 'found';
      readonly post: CommunityPostPublicResponse;
      readonly requestId: string;
    }
  | {
      readonly status: 'not_found';
      readonly requestId: string;
    }
  | {
      readonly status: 'error';
      readonly error: ApiProblemError | null;
      readonly detail: string;
      readonly requestId: string;
    };

export async function listPublishedCommunityPosts(
  query: Partial<ListCommunityPostsQuery> = {},
  options: CommunityFetchOptions = {},
): Promise<PaginatedResult<CommunityPostPublicResponse> | null> {
  const parsed = ListCommunityPostsQuerySchema.safeParse(query);
  if (!parsed.success) {
    return null;
  }

  const requestId = options.requestId ?? generateRequestId();
  const validated = parsed.data;

  try {
    const result = await apiFetch<PaginatedResult<CommunityPostPublicResponse>>(
      '/api/v1/community/posts',
      {
        method: 'GET',
        query: {
          page: validated.page,
          limit: validated.limit,
          kind: validated.kind,
        },
        baseUrl: options.baseUrl,
        timeoutMs: options.timeoutMs ?? 6000,
        requestId,
        cache: options.noStore ? 'no-store' : undefined,
        next: options.noStore
          ? undefined
          : { revalidate: COMMUNITY_REVALIDATE_SECONDS, tags: ['community'] },
        schema: PaginatedCommunityPublicResponseSchema,
      },
    );

    return result.data;
  } catch {
    return null;
  }
}

export async function getPublishedCommunityPostById(
  rawId: string | number,
  options: CommunityFetchOptions = {},
): Promise<CommunityPostLookupResult> {
  const requestId = options.requestId ?? generateRequestId();
  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return { status: 'not_found', requestId };
  }

  try {
    const result = await apiFetch<CommunityPostPublicResponse>(
      `/api/v1/community/posts/${parsedParam.data.id}`,
      {
        method: 'GET',
        baseUrl: options.baseUrl,
        timeoutMs: options.timeoutMs ?? 6000,
        requestId,
        cache: options.noStore ? 'no-store' : undefined,
        next: options.noStore
          ? undefined
          : {
              revalidate: COMMUNITY_REVALIDATE_SECONDS,
              tags: ['community', `community:${parsedParam.data.id}`],
            },
        schema: CommunityPostPublicResponseSchema,
      },
    );

    return {
      status: 'found',
      post: result.data,
      requestId: result.requestId,
    };
  } catch (error: unknown) {
    if (error instanceof ApiProblemError) {
      if (error.status === 404) {
        return { status: 'not_found', requestId: error.requestId };
      }
      return {
        status: 'error',
        error,
        detail: error.detail,
        requestId: error.requestId,
      };
    }

    const detail = error instanceof Error ? error.message : 'Unable to fetch community post';
    return {
      status: 'error',
      error: null,
      detail,
      requestId,
    };
  }
}

// ---------------------------------------------------------------------------
// Authenticated & CSRF-protected Browser BFF helpers (/api/community/*)
// ---------------------------------------------------------------------------

function resolveBffOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location.origin &&
    window.location.origin !== 'null'
  ) {
    return window.location.origin;
  }
  return 'http://localhost:3000';
}

export async function fetchMyCommunityPosts(
  query: Partial<ListMyCommunityPostsQuery> = {},
): Promise<PaginatedResult<CommunityPostDetailResponse>> {
  const parsed = ListMyCommunityPostsQuerySchema.parse(query);
  const result = await apiFetch<PaginatedResult<CommunityPostDetailResponse>>(
    '/api/community/posts/mine',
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
      schema: PaginatedCommunityDetailResponseSchema,
    },
  );
  return result.data;
}

export async function createCommunityPost(
  payload: CreateCommunityPostRequest,
): Promise<CommunityPostDetailResponse> {
  const validated = CreateCommunityPostRequestSchema.parse(payload);
  const result = await apiFetch<CommunityPostDetailResponse>('/api/community/posts', {
    method: 'POST',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: CommunityPostDetailResponseSchema,
  });
  return result.data;
}

export async function updateCommunityPost(
  id: number,
  payload: UpdateCommunityPostRequest,
): Promise<CommunityPostDetailResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const validated = UpdateCommunityPostRequestSchema.parse(payload);
  const result = await apiFetch<CommunityPostDetailResponse>(
    `/api/community/posts/${parsedId.id}`,
    {
      method: 'PATCH',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      body: validated,
      schema: CommunityPostDetailResponseSchema,
    },
  );
  return result.data;
}

export async function submitCommunityPostForReview(
  id: number,
): Promise<CommunityPostDetailResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const result = await apiFetch<CommunityPostDetailResponse>(
    `/api/community/posts/${parsedId.id}/submit`,
    {
      method: 'POST',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      schema: CommunityPostDetailResponseSchema,
    },
  );
  return result.data;
}

export async function archiveCommunityPost(id: number): Promise<CommunityPostDetailResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const result = await apiFetch<CommunityPostDetailResponse>(
    `/api/community/posts/${parsedId.id}/archive`,
    {
      method: 'POST',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      schema: CommunityPostDetailResponseSchema,
    },
  );
  return result.data;
}

export async function deleteCommunityPost(id: number): Promise<DeleteCommunityPostResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const result = await apiFetch<DeleteCommunityPostResponse>(
    `/api/community/posts/${parsedId.id}`,
    {
      method: 'DELETE',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      schema: DeleteCommunityPostResponseSchema,
    },
  );
  return result.data;
}

export async function submitAbuseReport(
  payload: CreateAbuseReportRequest,
): Promise<AbuseReportResponse> {
  const validated = CreateAbuseReportRequestSchema.parse(payload);
  const result = await apiFetch<AbuseReportResponse>('/api/community/reports', {
    method: 'POST',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: AbuseReportResponseSchema,
  });
  return result.data;
}
