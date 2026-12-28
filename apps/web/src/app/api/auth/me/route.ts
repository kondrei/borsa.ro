import {
  AuthUserResponseSchema,
  UpdateProfileRequestSchema,
  type AuthUserResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/auth/me';

export async function GET(request: NextRequest): Promise<NextResponse> {
  return executeAuthenticatedBffCall<AuthUserResponse>(request, {
    method: 'GET',
    backendPath: '/api/v1/users/me',
    instance: INSTANCE,
    schema: AuthUserResponseSchema,
    mapResponse: (user) => ({ user }),
  });
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    UpdateProfileRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<AuthUserResponse>(request, {
    method: 'PATCH',
    backendPath: '/api/v1/users/me',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: AuthUserResponseSchema,
    mapResponse: (user) => ({ user }),
  });
}
