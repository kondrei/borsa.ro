import type { ContentLocale } from '@/lib/i18n/config';

export const AUTH_NOTICE_CODES = [
  'session_expired',
  'session_revoked',
  'account_suspended',
  'password_reset',
  'email_verified',
  'signed_out',
] as const;

export type AuthNoticeCode = (typeof AUTH_NOTICE_CODES)[number];

const AUTH_NOTICE_SET = new Set<string>(AUTH_NOTICE_CODES);

export function isAuthNoticeCode(value: string | null | undefined): value is AuthNoticeCode {
  return typeof value === 'string' && AUTH_NOTICE_SET.has(value);
}

const DISALLOWED_REDIRECT_PREFIXES = ['/api/', '/_next/'] as const;
const AUTH_LOOP_SEGMENTS = ['/auth/login', '/auth/register'] as const;

function hasControlCharacter(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Sanitizes `next` / `returnTo` redirect targets to prevent open redirects and loops.
 * Only relative internal paths starting with a single `/` are permitted.
 */
export function sanitizeNextPath(rawNext: string | null | undefined, fallbackPath: string): string {
  if (typeof rawNext !== 'string') {
    return fallbackPath;
  }

  const trimmed = rawNext.trim();
  if (
    trimmed.length === 0 ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    hasControlCharacter(trimmed)
  ) {
    return fallbackPath;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, 'http://borsa.local');
  } catch {
    return fallbackPath;
  }

  if (parsed.origin !== 'http://borsa.local') {
    return fallbackPath;
  }

  const normalizedPath = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (!normalizedPath.startsWith('/') || normalizedPath.startsWith('//')) {
    return fallbackPath;
  }

  for (const prefix of DISALLOWED_REDIRECT_PREFIXES) {
    if (parsed.pathname.startsWith(prefix)) {
      return fallbackPath;
    }
  }

  for (const loopSegment of AUTH_LOOP_SEGMENTS) {
    if (
      parsed.pathname === loopSegment ||
      parsed.pathname.endsWith(loopSegment) ||
      parsed.pathname.includes(`${loopSegment}/`)
    ) {
      return fallbackPath;
    }
  }

  return normalizedPath;
}

export interface LoginRedirectOptions {
  readonly next?: string | undefined;
  readonly notice?: AuthNoticeCode | undefined;
}

export function buildLoginPath(locale: ContentLocale, options: LoginRedirectOptions = {}): string {
  const params = new URLSearchParams();

  if (options.next) {
    const safeNext = sanitizeNextPath(options.next, '');
    if (safeNext.length > 0) {
      params.set('next', safeNext);
    }
  }

  if (options.notice) {
    params.set('notice', options.notice);
  }

  const query = params.toString();
  return query.length > 0 ? `/${locale}/auth/login?${query}` : `/${locale}/auth/login`;
}
