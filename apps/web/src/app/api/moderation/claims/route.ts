import {
  ListBusinessClaimsQuerySchema,
  type BusinessClaimResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedModerationClaimsResponseSchema } from '@/lib/api';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/moderation/claims';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ListBusinessClaimsQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
    businessListingId: request.nextUrl.searchParams.get('businessListingId') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid business claims query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<BusinessClaimResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/business-claims',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      status: parsedQuery.data.status,
      businessListingId: parsedQuery.data.businessListingId,
    },
    schema: PaginatedModerationClaimsResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
