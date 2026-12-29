import type { AuthTokensResponse } from '@borsa/shared';
import type { ReadonlyRequestCookies } from 'next/dist/server/web/spec-extension/adapters/request-cookies';
import type { NextRequest, NextResponse } from 'next/server';

export const ACCESS_TOKEN_COOKIE_NAME = 'borsa_access_token';
export const REFRESH_TOKEN_COOKIE_NAME = 'borsa_refresh_token';

/** Fallback access cookie lifetime when backend returns null expiresInSeconds (dev mode). */
const DEV_FALLBACK_ACCESS_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const REFRESH_TOKEN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export interface AuthCookieOptions {
  readonly httpOnly: true;
  readonly sameSite: 'lax';
  readonly path: '/';
  readonly secure: boolean;
  readonly maxAge: number;
}

export interface AuthCookiePair {
  readonly accessToken: string | undefined;
  readonly refreshToken: string | undefined;
}

function isProductionCookieEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function buildAccessCookieOptions(expiresInSeconds: number | null): AuthCookieOptions {
  const maxAge =
    expiresInSeconds !== null && Number.isInteger(expiresInSeconds) && expiresInSeconds > 0
      ? expiresInSeconds
      : DEV_FALLBACK_ACCESS_MAX_AGE_SECONDS;

  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isProductionCookieEnv(),
    maxAge,
  };
}

export function buildRefreshCookieOptions(): AuthCookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isProductionCookieEnv(),
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
  };
}

export function buildClearCookieOptions(): AuthCookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isProductionCookieEnv(),
    maxAge: 0,
  };
}

export function setAuthCookies(response: NextResponse, tokens: AuthTokensResponse): void {
  response.cookies.set(
    ACCESS_TOKEN_COOKIE_NAME,
    tokens.accessToken,
    buildAccessCookieOptions(tokens.expiresInSeconds),
  );
  response.cookies.set(REFRESH_TOKEN_COOKIE_NAME, tokens.refreshToken, buildRefreshCookieOptions());
}

export function clearAuthCookies(response: NextResponse): void {
  const clearOptions = buildClearCookieOptions();
  response.cookies.set(ACCESS_TOKEN_COOKIE_NAME, '', clearOptions);
  response.cookies.set(REFRESH_TOKEN_COOKIE_NAME, '', clearOptions);
}

export function readAuthCookiesFromRequest(request: NextRequest): AuthCookiePair {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value;

  return {
    accessToken: accessToken && accessToken.length > 0 ? accessToken : undefined,
    refreshToken: refreshToken && refreshToken.length > 0 ? refreshToken : undefined,
  };
}

export function readAuthCookiesFromStore(cookieStore: ReadonlyRequestCookies): AuthCookiePair {
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE_NAME)?.value;

  return {
    accessToken: accessToken && accessToken.length > 0 ? accessToken : undefined,
    refreshToken: refreshToken && refreshToken.length > 0 ? refreshToken : undefined,
  };
}
