import {
  ListModerationQueueQuerySchema,
  type CommunityPostDetailResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedModerationQueueResponseSchema } from '@/lib/api';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/moderation/queue';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ListModerationQueueQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    kind: request.nextUrl.searchParams.get('kind') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid moderation queue query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<CommunityPostDetailResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/moderation/queue',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      kind: parsedQuery.data.kind,
      status: parsedQuery.data.status,
    },
    schema: PaginatedModerationQueueResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
