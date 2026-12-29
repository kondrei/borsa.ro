import {
  AcceptInvitationRequestSchema,
  AuthResponseSchema,
  type AuthResponse,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  enforceCsrf,
  extractRequestId,
  parseValidatedBody,
  problemFromError,
  setAuthCookies,
} from '@/lib/auth';

const INSTANCE = '/api/auth/accept-invitation';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    AcceptInvitationRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const result = await apiFetch<AuthResponse>('/api/v1/auth/accept-invitation', {
      method: 'POST',
      body: parsedBody.data,
      headers: buildBackendForwardHeaders(request),
      requestId,
      cache: 'no-store',
      schema: AuthResponseSchema,
    });

    const response = NextResponse.json(
      { user: result.data.user },
      {
        status: result.status,
        headers: {
          'Cache-Control': 'no-store',
          'x-request-id': result.requestId,
        },
      },
    );
    setAuthCookies(response, result.data.tokens);
    return response;
  } catch (error: unknown) {
    return problemFromError(error, INSTANCE, requestId);
  }
}
