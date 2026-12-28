import { NextResponse, type NextRequest } from 'next/server';
import {
  LOCALE_AUTO_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  extractCountryFromHeaders,
  isSupportedLocale,
  negotiateVisitorLocale,
} from '@/lib/i18n';

const PUBLIC_FILE_REGEX = /\.[a-zA-Z0-9]+$/;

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
