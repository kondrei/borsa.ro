import { USER_ROLE, type AuthResponse } from '@borsa/shared';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildLoginPath,
  coordinateServerRefresh,
  getRequiredRolesForPath,
  hasRequiredRole,
  isAccessTokenExpired,
  isGuestOnlyAuthPath,
  isProtectedPath,
  parseAccessTokenClaims,
  resetServerRefreshCoordinatorForTests,
  sanitizeNextPath,
  validateSameOriginMutation,
} from '@/lib/auth';

function encodeBase64Url(value: string): string {
  return Buffer.from(value, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = encodeBase64Url(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('auth utilities', () => {
  afterEach(() => {
    resetServerRefreshCoordinatorForTests();
  });

  describe('sanitizeNextPath & buildLoginPath', () => {
    it('allows safe relative internal paths with query params', () => {
      expect(sanitizeNextPath('/ro/account?tab=sessions', '/ro/account')).toBe(
        '/ro/account?tab=sessions',
      );
      expect(sanitizeNextPath('/en/dashboard/owner', '/en/account')).toBe('/en/dashboard/owner');
    });

    it('rejects open-redirect attempts and falls back safely', () => {
      expect(sanitizeNextPath('https://evil.example/phish', '/ro/account')).toBe('/ro/account');
      expect(sanitizeNextPath('//evil.example/phish', '/ro/account')).toBe('/ro/account');
      expect(sanitizeNextPath('/\\evil.example', '/ro/account')).toBe('/ro/account');
      expect(sanitizeNextPath('javascript:alert(1)', '/ro/account')).toBe('/ro/account');
      expect(sanitizeNextPath('/api/auth/logout', '/ro/account')).toBe('/ro/account');
      expect(sanitizeNextPath('/ro/auth/login', '/ro/account')).toBe('/ro/account');
    });

    it('builds localized login redirect URLs with sanitized next and notice', () => {
      expect(buildLoginPath('ro', { next: '/ro/account', notice: 'session_revoked' })).toBe(
        '/ro/auth/login?next=%2Fro%2Faccount&notice=session_revoked',
      );
      expect(buildLoginPath('en', { next: 'https://evil.com', notice: 'signed_out' })).toBe(
        '/en/auth/login?notice=signed_out',
      );
    });
  });

  describe('validateSameOriginMutation (CSRF)', () => {
    it('accepts requests with matching Origin header', () => {
      const request = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          origin: 'http://localhost:3000',
          'sec-fetch-site': 'same-origin',
        },
      });
      expect(validateSameOriginMutation(request)).toEqual({ ok: true });
    });

    it('rejects cross-origin requests and missing origin/referer headers', () => {
      const crossOrigin = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          origin: 'https://attacker.example',
        },
      });
      expect(validateSameOriginMutation(crossOrigin).ok).toBe(false);

      const missingHeaders = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
      });
      expect(validateSameOriginMutation(missingHeaders).ok).toBe(false);

      const crossSiteFetch = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          origin: 'http://localhost:3000',
          'sec-fetch-site': 'cross-site',
        },
      });
      expect(validateSameOriginMutation(crossSiteFetch).ok).toBe(false);
    });
  });

  describe('JWT payload parsing and role rules', () => {
    it('parses valid access token claims and checks expiration', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 600;
      const token = makeFakeJwt({
        sub: '42',
        email: 'member@borsa.ro',
        role: USER_ROLE.MODERATOR,
        sid: 7,
        typ: 'access',
        exp: futureExp,
      });

      const claims = parseAccessTokenClaims(token);
      expect(claims).toEqual({
        userId: 42,
        email: 'member@borsa.ro',
        role: USER_ROLE.MODERATOR,
        sessionId: 7,
        exp: futureExp,
      });
      expect(claims ? isAccessTokenExpired(claims) : true).toBe(false);
    });

    it('rejects invalid token structures and checks RBAC prefixes', () => {
      expect(parseAccessTokenClaims('not-a-jwt')).toBeNull();
      expect(isProtectedPath('/account')).toBe(true);
      expect(isProtectedPath('/dashboard/admin')).toBe(true);
      expect(isProtectedPath('/articles')).toBe(false);
      expect(isGuestOnlyAuthPath('/auth/login')).toBe(true);
      expect(isGuestOnlyAuthPath('/auth/register')).toBe(true);
      expect(isGuestOnlyAuthPath('/auth/forgot-password')).toBe(false);

      const adminRoles = getRequiredRolesForPath('/dashboard/admin');
      expect(adminRoles).toEqual([USER_ROLE.ADMIN]);
      expect(adminRoles ? hasRequiredRole(USER_ROLE.MEMBER, adminRoles) : true).toBe(false);
      expect(adminRoles ? hasRequiredRole(USER_ROLE.ADMIN, adminRoles) : false).toBe(true);
    });
  });

  describe('coordinateServerRefresh', () => {
    it('deduplicates concurrent refresh calls for the same refresh token', async () => {
      const authResponse: AuthResponse = {
        user: {
          id: 1,
          email: 'user@borsa.ro',
          displayName: 'Andrei',
          role: USER_ROLE.MEMBER,
          status: 'active',
          emailVerifiedAt: null,
          lastLoginAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        tokens: {
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token-value-123456',
          tokenType: 'Bearer',
          expiresInSeconds: 900,
        },
      };

      const executor = vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 25));
        return authResponse;
      });

      const [first, second] = await Promise.all([
        coordinateServerRefresh('shared-old-refresh-token-123456', executor),
        coordinateServerRefresh('shared-old-refresh-token-123456', executor),
      ]);

      expect(executor).toHaveBeenCalledTimes(1);
      expect(first).toEqual(authResponse);
      expect(second).toEqual(authResponse);
    });
  });
});
