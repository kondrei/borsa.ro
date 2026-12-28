import { NextResponse, type NextRequest } from 'next/server';
import { readAuthCookiesFromRequest } from '@/lib/auth/cookies';
import { isAccessTokenExpired, parseAccessTokenClaims } from '@/lib/auth/jwt-payload';
import { buildLoginPath, sanitizeNextPath } from '@/lib/auth/redirect';
import {
  getRequiredRolesForPath,
  hasRequiredRole,
  isGuestOnlyAuthPath,
  isProtectedPath,
} from '@/lib/auth/roles';
import {
  LOCALE_AUTO_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  extractCountryFromHeaders,
  isSupportedLocale,
  negotiateVisitorLocale,
  type ContentLocale,
} from '@/lib/i18n';

const PUBLIC_FILE_REGEX = /\.[a-zA-Z0-9]+$/;

function applyAuthRouteGuards(
  request: NextRequest,
  locale: ContentLocale,
  localeStrippedPath: string,
): NextResponse | null {
  const { accessToken, refreshToken } = readAuthCookiesFromRequest(request);
  const claims = accessToken ? parseAccessTokenClaims(accessToken) : null;
  const hasValidAccessToken = claims !== null && !isAccessTokenExpired(claims);
  const hasAnySessionCookie = hasValidAccessToken || Boolean(refreshToken);

  if (isGuestOnlyAuthPath(localeStrippedPath) && hasValidAccessToken) {
    const rawNext = request.nextUrl.searchParams.get('next');
    const safeTarget = sanitizeNextPath(rawNext, `/${locale}/account`);
    return NextResponse.redirect(new URL(safeTarget, request.url), 307);
  }

  if (isProtectedPath(localeStrippedPath)) {
    if (!hasAnySessionCookie) {
      const requestedFullPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
      const loginPath = buildLoginPath(locale, { next: requestedFullPath });
      return NextResponse.redirect(new URL(loginPath, request.url), 307);
    }

    const requiredRoles = getRequiredRolesForPath(localeStrippedPath);
    if (requiredRoles && hasValidAccessToken && !hasRequiredRole(claims.role, requiredRoles)) {
      return NextResponse.redirect(new URL(`/${locale}/unauthorized`, request.url), 307);
    }
  }

  return null;
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    PUBLIC_FILE_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && isSupportedLocale(firstSegment)) {
    const remainingSegments = segments.slice(1);
    const localeStrippedPath =
      remainingSegments.length > 0 ? `/${remainingSegments.join('/')}` : '/';

    const guardResponse = applyAuthRouteGuards(request, firstSegment, localeStrippedPath);
    if (guardResponse) {
      return guardResponse;
    }

    const response = NextResponse.next();
    response.headers.set('x-borsa-locale', firstSegment);
    return response;
  }

  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  const countryCode = extractCountryFromHeaders(request.headers);
  const acceptLanguage = request.headers.get('accept-language');

  const { locale: negotiatedLocale, needsClientGeoFallback } = negotiateVisitorLocale({
    cookieLocale,
    acceptLanguage,
    countryCode,
  });

  const targetPath = pathname === '/' ? `/${negotiatedLocale}` : `/${negotiatedLocale}${pathname}`;
  const redirectUrl = new URL(`${targetPath}${search}`, request.url);
  const response = NextResponse.redirect(redirectUrl, 307);

  if (needsClientGeoFallback) {
    response.cookies.set(LOCALE_AUTO_COOKIE_NAME, '1', {
      path: '/',
      maxAge: 60,
      sameSite: 'lax',
      httpOnly: false,
    });
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)'],
};
