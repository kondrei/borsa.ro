import {
  ConfirmMediaUploadRequestSchema,
  IdParamSchema,
  MediaAssetResponseSchema,
  type MediaAssetResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface MediaConfirmRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  request: NextRequest,
  context: MediaConfirmRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/media/${rawId}/confirm`;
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

  const parsedBody = await parseValidatedBody(
    request,
    ConfirmMediaUploadRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<MediaAssetResponse>(request, {
    method: 'POST',
    backendPath: `/api/v1/media/${parsedParam.data.id}/confirm`,
    instance,
    body: parsedBody.data,
    schema: MediaAssetResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
