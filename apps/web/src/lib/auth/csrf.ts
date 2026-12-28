import type { NextRequest } from 'next/server';

export type CsrfValidationResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

function collectAllowedOrigins(request: NextRequest): Set<string> {
  const allowed = new Set<string>();

  const requestOrigin = normalizeOrigin(request.nextUrl.origin);
  if (requestOrigin) {
    allowed.add(requestOrigin);
  }

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (host) {
    const protoHeader = request.headers.get('x-forwarded-proto');
    const proto = protoHeader
      ? protoHeader.split(',')[0]?.trim().toLowerCase()
      : request.nextUrl.protocol.replace(':', '');
    if (proto === 'http' || proto === 'https') {
      const hostOrigin = normalizeOrigin(`${proto}://${host.trim()}`);
      if (hostOrigin) {
        allowed.add(hostOrigin);
      }
    }
  }

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredSiteUrl) {
    const configuredOrigin = normalizeOrigin(configuredSiteUrl);
    if (configuredOrigin) {
      allowed.add(configuredOrigin);
    }
  }

  return allowed;
}

/**
 * Validates `Sec-Fetch-Site`, `Origin`, and `Referer` on state-changing BFF routes
 * to mitigate Cross-Site Request Forgery (CSRF).
 */
export function validateSameOriginMutation(request: NextRequest): CsrfValidationResult {
  const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return { ok: false, reason: 'Cross-site mutation requests are not permitted.' };
  }

  const allowedOrigins = collectAllowedOrigins(request);
  const originHeader = request.headers.get('origin');

  if (originHeader !== null) {
    const normalizedOrigin = normalizeOrigin(originHeader);
    if (!normalizedOrigin || !allowedOrigins.has(normalizedOrigin)) {
      return { ok: false, reason: 'Request origin does not match allowed site origin.' };
    }
    return { ok: true };
  }

  const refererHeader = request.headers.get('referer');
  if (refererHeader !== null) {
    const normalizedReferer = normalizeOrigin(refererHeader);
    if (!normalizedReferer || !allowedOrigins.has(normalizedReferer)) {
      return { ok: false, reason: 'Request referer does not match allowed site origin.' };
    }
    return { ok: true };
  }

  return { ok: false, reason: 'Missing Origin or Referer header on state-changing request.' };
}
