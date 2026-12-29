import { NextResponse, type NextRequest } from 'next/server';
import { ApiProblemError } from '@/lib/api';
import {
  createProblemResponse,
  enforceCsrf,
  extractRequestId,
  performBackendRefresh,
  problemFromError,
  readAuthCookiesFromRequest,
  setAuthCookies,
  type BffAuthAction,
} from '@/lib/auth';

const INSTANCE = '/api/auth/refresh';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const { refreshToken } = readAuthCookiesFromRequest(request);
  if (!refreshToken) {
    return createProblemResponse(
      {
        type: 'https://borsa.ro/problems/unauthenticated',
        title: 'Unauthorized',
        status: 401,
        detail: 'No active refresh session cookie found.',
        instance: INSTANCE,
        requestId,
        timestamp: new Date().toISOString(),
      },
      { clearCookies: true, authAction: 'session_expired' },
    );
  }

  try {
    const auth = await performBackendRefresh(request, refreshToken, requestId);
    const response = NextResponse.json(
      { user: auth.user },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'x-request-id': requestId,
        },
      },
    );
    setAuthCookies(response, auth.tokens);
    return response;
  } catch (error: unknown) {
    const status = error instanceof ApiProblemError ? error.status : 503;
    const shouldClear = status === 401 || status === 403;
    const authAction: BffAuthAction | undefined =
      status === 403 ? 'account_suspended' : status === 401 ? 'session_revoked' : undefined;

    return problemFromError(error, INSTANCE, requestId, {
      clearCookies: shouldClear,
      authAction,
    });
  }
}
