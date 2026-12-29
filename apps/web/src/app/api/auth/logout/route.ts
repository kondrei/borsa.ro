import { LogoutResponseSchema, type LogoutResponse } from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  clearAuthCookies,
  enforceCsrf,
  extractRequestId,
  readAuthCookiesFromRequest,
} from '@/lib/auth';

const INSTANCE = '/api/auth/logout';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const { accessToken, refreshToken } = readAuthCookiesFromRequest(request);
  let revokedCount = 0;

  if (accessToken && refreshToken) {
    try {
      const result = await apiFetch<LogoutResponse>('/api/v1/auth/logout', {
        method: 'POST',
        body: { refreshToken },
        headers: buildBackendForwardHeaders(request, accessToken),
        requestId,
        cache: 'no-store',
        schema: LogoutResponseSchema,
      });
      revokedCount = result.data.revokedCount;
    } catch {
      // Always clear local cookies on logout even if the upstream session is already expired/revoked.
    }
  }

  const response = NextResponse.json(
    { revokedCount },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'x-request-id': requestId,
      },
    },
  );
  clearAuthCookies(response);
  return response;
}
