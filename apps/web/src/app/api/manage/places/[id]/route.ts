import {
  DeleteDirectoryResourceResponseSchema,
  DirectoryLocaleQuerySchema,
  IdParamSchema,
  PlaceResponseSchema,
  UpdatePlaceRequestSchema,
  type DeleteDirectoryResourceResponse,
  type PlaceResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

export interface ManagePlaceByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: ManagePlaceByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/places/${rawId}`;
  const requestId = extractRequestId(request);

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Place identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedLocale = DirectoryLocaleQuerySchema.safeParse({
    locale: request.nextUrl.searchParams.get('locale') ?? undefined,
  });
  if (!parsedLocale.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid locale parameter.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PlaceResponse>(request, {
    method: 'GET',
    backendPath: `/api/v1/places/${parsedParam.data.id}`,
    instance,
    query: { locale: parsedLocale.data.locale },
    schema: PlaceResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function PATCH(
  request: NextRequest,
  context: ManagePlaceByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/places/${rawId}`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Place identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    UpdatePlaceRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<PlaceResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/places/${parsedParam.data.id}`,
    instance,
    body: parsedBody.data,
    schema: PlaceResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('places');
  }
  return response;
}

export async function DELETE(
  request: NextRequest,
  context: ManagePlaceByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/places/${rawId}`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Place identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const response = await executeAuthenticatedBffCall<DeleteDirectoryResourceResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/places/${parsedParam.data.id}`,
    instance,
    schema: DeleteDirectoryResourceResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('places');
  }
  return response;
}
