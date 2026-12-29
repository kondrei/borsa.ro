import { USER_ROLE, type AuthResponse } from '@borsa/shared';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { POST as refreshPost } from '@/app/api/auth/refresh/route';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  AUTH_ACTION_HEADER,
  REFRESH_TOKEN_COOKIE_NAME,
  resetServerRefreshCoordinatorForTests,
} from '@/lib/auth';

const SAMPLE_AUTH_RESPONSE: AuthResponse = {
  user: {
    id: 7,
    email: 'ion@borsa.ro',
    displayName: 'Ion Popescu',
    role: USER_ROLE.MEMBER,
    status: 'active',
    emailVerifiedAt: '2026-01-01T10:00:00.000Z',
    lastLoginAt: '2026-01-02T10:00:00.000Z',
    createdAt: '2026-01-01T09:00:00.000Z',
  },
  tokens: {
    accessToken: 'jwt-access-secret-value',
    refreshToken: 'refresh-token-secret-value-123456',
    tokenType: 'Bearer',
    expiresInSeconds: 900,
  },
};

describe('BFF auth route handlers', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3001';
    process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
    process.env.NEXT_PUBLIC_BILLING_ENABLED = 'false';
    resetServerRefreshCoordinatorForTests();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('POST /api/auth/login sets HttpOnly cookies and never leaks tokens in JSON body', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(SAMPLE_AUTH_RESPONSE), {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'x-request-id': 'req-login-1',
        },
      }),
    );

    const request = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({
        email: 'ion@borsa.ro',
        password: 'super-secure-password',
      }),
    });

    const response = await loginPost(request);
    expect(response.status).toBe(200);

    const body = (await response.json()) as Record<string, unknown>;
    expect(body['user']).toEqual(SAMPLE_AUTH_RESPONSE.user);
    expect(body['tokens']).toBeUndefined();

    const setCookieHeaders = response.headers.getSetCookie();
    expect(setCookieHeaders.some((c) => c.startsWith(`${ACCESS_TOKEN_COOKIE_NAME}=`))).toBe(true);
    expect(setCookieHeaders.some((c) => c.startsWith(`${REFRESH_TOKEN_COOKIE_NAME}=`))).toBe(true);
    expect(setCookieHeaders.every((c) => c.toLowerCase().includes('httponly'))).toBe(true);
    expect(setCookieHeaders.every((c) => c.toLowerCase().includes('samesite=lax'))).toBe(true);
  });

  it('POST /api/auth/login rejects cross-origin CSRF attempts with 403', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://evil.example',
      },
      body: JSON.stringify({
        email: 'ion@borsa.ro',
        password: 'super-secure-password',
      }),
    });

    const response = await loginPost(request);
    expect(response.status).toBe(403);
  });

  it('POST /api/auth/refresh clears cookies on 401 reuse revocation', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'Refresh token reuse detected. Session family revoked.',
          instance: '/api/v1/auth/refresh',
          requestId: 'req-reuse-1',
          timestamp: '2026-01-02T10:00:00.000Z',
        }),
        {
          status: 401,
          headers: { 'content-type': 'application/problem+json' },
        },
      ),
    );

    const request = new NextRequest('http://localhost:3000/api/auth/refresh', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${REFRESH_TOKEN_COOKIE_NAME}=reused-refresh-token-123456`,
      },
    });

    const response = await refreshPost(request);
    expect(response.status).toBe(401);
    expect(response.headers.get(AUTH_ACTION_HEADER)).toBe('session_revoked');

    const cookies = response.headers.getSetCookie();
    expect(
      cookies.some((c) => c.startsWith(`${ACCESS_TOKEN_COOKIE_NAME}=`) && c.includes('Max-Age=0')),
    ).toBe(true);
    expect(
      cookies.some((c) => c.startsWith(`${REFRESH_TOKEN_COOKIE_NAME}=`) && c.includes('Max-Age=0')),
    ).toBe(true);
  });

  it('POST /api/auth/logout clears auth cookies even when upstream fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Upstream unreachable'));

    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=abc; ${REFRESH_TOKEN_COOKIE_NAME}=def-1234567890123456`,
      },
    });

    const response = await logoutPost(request);
    expect(response.status).toBe(200);
    const cookies = response.headers.getSetCookie();
    expect(
      cookies.some((c) => c.startsWith(`${ACCESS_TOKEN_COOKIE_NAME}=`) && c.includes('Max-Age=0')),
    ).toBe(true);
    expect(
      cookies.some((c) => c.startsWith(`${REFRESH_TOKEN_COOKIE_NAME}=`) && c.includes('Max-Age=0')),
    ).toBe(true);
  });
});
