import {
  BusinessListingResponseSchema,
  CreateBusinessListingRequestSchema,
  ManageListBusinessesQuerySchema,
  type BusinessListingResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedManageBusinessesResponseSchema } from '@/lib/api';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

const INSTANCE = '/api/manage/businesses';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ManageListBusinessesQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
    businessType: request.nextUrl.searchParams.get('businessType') ?? undefined,
    placeId: request.nextUrl.searchParams.get('placeId') ?? undefined,
    isFeatured: request.nextUrl.searchParams.get('isFeatured') ?? undefined,
    isVerified: request.nextUrl.searchParams.get('isVerified') ?? undefined,
    search: request.nextUrl.searchParams.get('search') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid business management list query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<BusinessListingResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/businesses/manage',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      locale: parsedQuery.data.locale,
      status: parsedQuery.data.status,
      businessType: parsedQuery.data.businessType,
      placeId: parsedQuery.data.placeId,
      isFeatured: parsedQuery.data.isFeatured,
      isVerified: parsedQuery.data.isVerified,
      search: parsedQuery.data.search,
    },
    schema: PaginatedManageBusinessesResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateBusinessListingRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<BusinessListingResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/businesses',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: BusinessListingResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('businesses');
  }
  return response;
}
