import {
  DeleteMediaAssetResponseSchema,
  IdParamSchema,
  MediaAssetResponseSchema,
  type DeleteMediaAssetResponse,
  type MediaAssetResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
} from '@/lib/auth';

export interface MediaByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: MediaByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/media/${rawId}`;
  const requestId = extractRequestId(request);

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Media asset identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<MediaAssetResponse>(request, {
    method: 'GET',
    backendPath: `/api/v1/media/${parsedParam.data.id}`,
    instance,
    schema: MediaAssetResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function DELETE(
  request: NextRequest,
  context: MediaByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/media/${rawId}`;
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
      detail: 'Media asset identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<DeleteMediaAssetResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/media/${parsedParam.data.id}`,
    instance,
    schema: DeleteMediaAssetResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
