import { USER_ROLE, type UserRole } from '@borsa/shared';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { ACCESS_TOKEN_COOKIE_NAME } from '@/lib/auth/cookies';
import { middleware } from '@/middleware';

function makeAccessToken(role: UserRole, expOffsetSeconds = 600): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'utf8').toString(
    'base64url',
  );
  const payload = Buffer.from(
    JSON.stringify({
      sub: '12',
      email: 'test@borsa.ro',
      role,
      sid: 3,
      typ: 'access',
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
    }),
    'utf8',
  ).toString('base64url');
  return `${header}.${payload}.sig`;
}

describe('middleware auth and RBAC guards', () => {
  it('redirects unauthenticated visitors from /ro/account to login with next param', () => {
    const request = new NextRequest('http://localhost:3000/ro/account');
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/ro/auth/login?next=%2Fro%2Faccount',
    );
  });

  it('redirects authenticated users away from /ro/auth/login to /ro/account', () => {
    const token = makeAccessToken(USER_ROLE.MEMBER);
    const request = new NextRequest('http://localhost:3000/ro/auth/login', {
      headers: {
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=${token}`,
      },
    });
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/ro/account');
  });

  it('redirects a member accessing /ro/dashboard/admin to /ro/unauthorized', () => {
    const token = makeAccessToken(USER_ROLE.MEMBER);
    const request = new NextRequest('http://localhost:3000/ro/dashboard/admin', {
      headers: {
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=${token}`,
      },
    });
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/ro/unauthorized');
  });

  it('allows an admin to access /ro/dashboard/admin', () => {
    const token = makeAccessToken(USER_ROLE.ADMIN);
    const request = new NextRequest('http://localhost:3000/ro/dashboard/admin', {
      headers: {
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=${token}`,
      },
    });
    const response = middleware(request);

    expect(response.status).toBe(200);
    expect(response.headers.get('x-borsa-locale')).toBe('ro');
  });

  it('allows a business_owner on /en/dashboard/owner but blocks /en/dashboard/moderator', () => {
    const token = makeAccessToken(USER_ROLE.BUSINESS_OWNER);

    const ownerReq = new NextRequest('http://localhost:3000/en/dashboard/owner', {
      headers: { cookie: `${ACCESS_TOKEN_COOKIE_NAME}=${token}` },
    });
    expect(middleware(ownerReq).status).toBe(200);

    const modReq = new NextRequest('http://localhost:3000/en/dashboard/moderator', {
      headers: { cookie: `${ACCESS_TOKEN_COOKIE_NAME}=${token}` },
    });
    const modRes = middleware(modReq);
    expect(modRes.status).toBe(307);
    expect(modRes.headers.get('location')).toBe('http://localhost:3000/en/unauthorized');
  });
});
