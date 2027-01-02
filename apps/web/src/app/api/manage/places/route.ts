import {
  CreatePlaceRequestSchema,
  ManageListPlacesQuerySchema,
  PlaceResponseSchema,
  type PaginatedResult,
  type PlaceResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedManagePlacesResponseSchema } from '@/lib/api';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

const INSTANCE = '/api/manage/places';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ManageListPlacesQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
    category: request.nextUrl.searchParams.get('category') ?? undefined,
    isPublished: request.nextUrl.searchParams.get('isPublished') ?? undefined,
    search: request.nextUrl.searchParams.get('search') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid place management list query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<PlaceResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/places/manage',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      locale: parsedQuery.data.locale,
      category: parsedQuery.data.category,
      isPublished: parsedQuery.data.isPublished,
      search: parsedQuery.data.search,
    },
    schema: PaginatedManagePlacesResponseSchema,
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
    CreatePlaceRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<PlaceResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/places',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: PlaceResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('places');
  }
  return response;
}
