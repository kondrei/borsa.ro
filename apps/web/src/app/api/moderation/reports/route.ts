import {
  ListAbuseReportsQuerySchema,
  type AbuseReportResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedAbuseReportsResponseSchema } from '@/lib/api';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/moderation/reports';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ListAbuseReportsQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
    targetType: request.nextUrl.searchParams.get('targetType') ?? undefined,
    reason: request.nextUrl.searchParams.get('reason') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid abuse reports query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<AbuseReportResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/moderation/reports',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      status: parsedQuery.data.status,
      targetType: parsedQuery.data.targetType,
      reason: parsedQuery.data.reason,
    },
    schema: PaginatedAbuseReportsResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
