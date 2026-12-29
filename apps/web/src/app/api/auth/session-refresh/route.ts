import { NextResponse, type NextRequest } from 'next/server';
import { ApiProblemError } from '@/lib/api';
import {
  buildLoginPath,
  clearAuthCookies,
  extractRequestId,
  performBackendRefresh,
  readAuthCookiesFromRequest,
  sanitizeNextPath,
  setAuthCookies,
} from '@/lib/auth';
import { resolveLocale } from '@/lib/i18n';

/**
 * Server-navigation refresh bridge: when a Server Component detects an expired/missing
 * access token with a valid refresh cookie, it redirects here so this Route Handler can
 * rotate HttpOnly cookies safely and redirect back to the requested internal path.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const locale = resolveLocale(request.nextUrl.searchParams.get('locale'));
  const fallbackTarget = `/${locale}/account`;
  const safeNext = sanitizeNextPath(request.nextUrl.searchParams.get('next'), fallbackTarget);
  const { refreshToken } = readAuthCookiesFromRequest(request);

  if (!refreshToken) {
    const loginPath = buildLoginPath(locale, { next: safeNext, notice: 'session_expired' });
    const response = NextResponse.redirect(new URL(loginPath, request.url), 307);
    clearAuthCookies(response);
    return response;
  }

  try {
    const auth = await performBackendRefresh(request, refreshToken, requestId);
    const response = NextResponse.redirect(new URL(safeNext, request.url), 307);
    setAuthCookies(response, auth.tokens);
    return response;
  } catch (error: unknown) {
    const status = error instanceof ApiProblemError ? error.status : 503;
    const notice = status === 403 ? 'account_suspended' : 'session_revoked';
    const loginPath = buildLoginPath(locale, {
      next: status === 403 ? undefined : safeNext,
      notice,
    });
    const response = NextResponse.redirect(new URL(loginPath, request.url), 307);
    clearAuthCookies(response);
    return response;
  }
}
