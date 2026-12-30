import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getMyClaims } from '@/app/api/directory/claims/mine/route';
import { POST as postClaim } from '@/app/api/directory/claims/route';
import { PATCH as withdrawClaim } from '@/app/api/directory/claims/[id]/withdraw/route';
import { ACCESS_TOKEN_COOKIE_NAME } from '@/lib/auth/cookies';

describe('Business Claims BFF Route Handlers', () => {
  const originalEnv = { ...process.env };
  const fetchSpy = vi.fn();

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3001';
    process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
    process.env.NEXT_PUBLIC_BILLING_ENABLED = 'false';
    vi.stubGlobal('fetch', fetchSpy);
    fetchSpy.mockReset();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it('rejects cross-origin POST /api/directory/claims with 403 CSRF problem', async () => {
    const req = new NextRequest('http://localhost:3000/api/directory/claims', {
      method: 'POST',
      headers: {
        origin: 'https://evil.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        businessListingId: 1,
        evidenceNote: 'Administrator CUI RO12345678',
      }),
    });

    const res = await postClaim(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { type: string };
    expect(body.type).toBe('https://borsa.ro/problems/csrf-rejected');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 401 when unauthenticated on GET /api/directory/claims/mine', async () => {
    const req = new NextRequest('http://localhost:3000/api/directory/claims/mine', {
      method: 'GET',
    });

    const res = await getMyClaims(req);
    expect(res.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards HttpOnly access token and passes through 409 RFC 9457 conflict on duplicate claim', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/conflict',
          title: 'Conflict',
          status: 409,
          detail: 'You already have a pending claim request for this business listing.',
          instance: '/api/v1/business-claims',
          requestId: 'req-conflict-1',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 409,
          headers: {
            'content-type': 'application/problem+json',
            'x-request-id': 'req-conflict-1',
          },
        },
      ),
    );

    const req = new NextRequest('http://localhost:3000/api/directory/claims', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=valid-access-token`,
      },
      body: JSON.stringify({
        businessListingId: 1,
        evidenceNote: 'Sunt administratorul Pensiunii Rodna, CUI RO12345678.',
      }),
    });

    const res = await postClaim(req);
    expect(res.status).toBe(409);
    expect(res.headers.get('x-request-id')).toBe('req-conflict-1');
    const body = (await res.json()) as { detail: string; status: number };
    expect(body.detail).toContain('pending claim request');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer valid-access-token');
  });

  it('does not clear auth cookies when withdraw returns 403 policy error', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/forbidden',
          title: 'Forbidden',
          status: 403,
          detail: 'Only the claimant can withdraw this claim.',
          instance: '/api/v1/business-claims/9/withdraw',
          requestId: 'req-403',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 403,
          headers: { 'content-type': 'application/problem+json' },
        },
      ),
    );

    const req = new NextRequest('http://localhost:3000/api/directory/claims/9/withdraw', {
      method: 'PATCH',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=valid-access-token`,
      },
    });

    const res = await withdrawClaim(req, { params: Promise.resolve({ id: '9' }) });
    expect(res.status).toBe(403);
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});
