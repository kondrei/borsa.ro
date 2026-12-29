import {
  ChangePasswordRequestSchema,
  ChangePasswordResponseSchema,
  type ChangePasswordResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/auth/change-password';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    ChangePasswordRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<ChangePasswordResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/auth/change-password',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: ChangePasswordResponseSchema,
  });
}
