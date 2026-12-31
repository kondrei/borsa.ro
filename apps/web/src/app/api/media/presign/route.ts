import {
  CreatePresignedUploadRequestSchema,
  PresignedUploadResponseSchema,
  type PresignedUploadResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/media/presign';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreatePresignedUploadRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<PresignedUploadResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/media/presign',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: PresignedUploadResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
