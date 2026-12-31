import {
  ListMyCommunityPostsQuerySchema,
  type CommunityPostDetailResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedCommunityDetailResponseSchema } from '@/lib/api/community';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/community/posts/mine';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const rawPage = request.nextUrl.searchParams.get('page') ?? undefined;
  const rawLimit = request.nextUrl.searchParams.get('limit') ?? undefined;
  const rawKind = request.nextUrl.searchParams.get('kind') ?? undefined;
  const rawStatus = request.nextUrl.searchParams.get('status') ?? undefined;

  const parsedQuery = ListMyCommunityPostsQuerySchema.safeParse({
    ...(rawPage !== undefined ? { page: rawPage } : {}),
    ...(rawLimit !== undefined ? { limit: rawLimit } : {}),
    ...(rawKind !== undefined ? { kind: rawKind } : {}),
    ...(rawStatus !== undefined ? { status: rawStatus } : {}),
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid community posts query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<CommunityPostDetailResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/community/posts/mine',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      kind: parsedQuery.data.kind,
      status: parsedQuery.data.status,
    },
    schema: PaginatedCommunityDetailResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
