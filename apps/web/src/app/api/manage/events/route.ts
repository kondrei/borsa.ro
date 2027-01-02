import {
  CreateEventRequestSchema,
  EventResponseSchema,
  ManageListEventsQuerySchema,
  type EventResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedManageEventsResponseSchema } from '@/lib/api';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

const INSTANCE = '/api/manage/events';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ManageListEventsQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
    category: request.nextUrl.searchParams.get('category') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
    placeId: request.nextUrl.searchParams.get('placeId') ?? undefined,
    isFeatured: request.nextUrl.searchParams.get('isFeatured') ?? undefined,
    from: request.nextUrl.searchParams.get('from') ?? undefined,
    to: request.nextUrl.searchParams.get('to') ?? undefined,
    search: request.nextUrl.searchParams.get('search') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid event management list query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<EventResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/events/manage',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      locale: parsedQuery.data.locale,
      category: parsedQuery.data.category,
      status: parsedQuery.data.status,
      placeId: parsedQuery.data.placeId,
      isFeatured: parsedQuery.data.isFeatured,
      from: parsedQuery.data.from,
      to: parsedQuery.data.to,
      search: parsedQuery.data.search,
    },
    schema: PaginatedManageEventsResponseSchema,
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
    CreateEventRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<EventResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/events',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: EventResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('events');
  }
  return response;
}
