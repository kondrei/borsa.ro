import {
  ResetPasswordRequestSchema,
  ResetPasswordResponseSchema,
  type ResetPasswordResponse,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  clearAuthCookies,
  enforceCsrf,
  extractRequestId,
  parseValidatedBody,
  problemFromError,
} from '@/lib/auth';

const INSTANCE = '/api/auth/reset-password';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    ResetPasswordRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const result = await apiFetch<ResetPasswordResponse>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: parsedBody.data,
      headers: buildBackendForwardHeaders(request),
      requestId,
      cache: 'no-store',
      schema: ResetPasswordResponseSchema,
    });

    const response = NextResponse.json(result.data, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
        'x-request-id': result.requestId,
      },
    });
    clearAuthCookies(response);
    return response;
  } catch (error: unknown) {
    return problemFromError(error, INSTANCE, requestId);
  }
}
