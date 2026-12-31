import {
  BusinessListingResponseSchema,
  DirectoryLocaleQuerySchema,
  IdParamSchema,
  UpdateBusinessListingRequestSchema,
  type BusinessListingResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface OwnerListingByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: OwnerListingByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/owner/listings/${rawId}`;
  const requestId = extractRequestId(request);

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Business listing identifier must be a positive 32-bit integer.',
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

  return executeAuthenticatedBffCall<BusinessListingResponse>(request, {
    method: 'GET',
    backendPath: `/api/v1/businesses/${parsedParam.data.id}`,
    instance,
    query: { locale: parsedLocale.data.locale },
    schema: BusinessListingResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function PATCH(
  request: NextRequest,
  context: OwnerListingByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/owner/listings/${rawId}`;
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
      detail: 'Business listing identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    UpdateBusinessListingRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<BusinessListingResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/businesses/${parsedParam.data.id}`,
    instance,
    body: parsedBody.data,
    schema: BusinessListingResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
