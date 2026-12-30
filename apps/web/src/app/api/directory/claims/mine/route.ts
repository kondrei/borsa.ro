import {
  PaginationQuerySchema,
  type BusinessClaimResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedBusinessClaimsResponseSchema } from '@/lib/api/directory';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/directory/claims/mine';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const rawPage = request.nextUrl.searchParams.get('page') ?? undefined;
  const rawLimit = request.nextUrl.searchParams.get('limit') ?? undefined;

  const parsedQuery = PaginationQuerySchema.safeParse({
    ...(rawPage !== undefined ? { page: rawPage } : {}),
    ...(rawLimit !== undefined ? { limit: rawLimit } : {}),
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Pagination parameters must be positive integers.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<BusinessClaimResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/business-claims/mine',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
    },
    schema: PaginatedBusinessClaimsResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
