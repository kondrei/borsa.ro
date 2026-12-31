import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as archivePost } from '@/app/api/community/posts/[id]/archive/route';
import { DELETE as deletePost, PATCH as patchPost } from '@/app/api/community/posts/[id]/route';
import { POST as submitPost } from '@/app/api/community/posts/[id]/submit/route';
import { GET as getMyPosts } from '@/app/api/community/posts/mine/route';
import { POST as createPost } from '@/app/api/community/posts/route';
import { POST as createReport } from '@/app/api/community/reports/route';
import { ACCESS_TOKEN_COOKIE_NAME } from '@/lib/auth/cookies';

describe('Community & Moderation BFF Route Handlers', () => {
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

  it('rejects cross-origin POST /api/community/posts with 403 CSRF problem', async () => {
    const req = new NextRequest('http://localhost:3000/api/community/posts', {
      method: 'POST',
      headers: {
        origin: 'https://evil.example',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        kind: 'small_ad',
        title: 'Lemne de foc Borșa',
        body: 'Vând lemne de foc uscate cu livrare în Borșa.',
        submitForReview: false,
      }),
    });

    const res = await createPost(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { type: string };
    expect(body.type).toBe('https://borsa.ro/problems/csrf-rejected');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 401 when unauthenticated on GET /api/community/posts/mine', async () => {
    const req = new NextRequest('http://localhost:3000/api/community/posts/mine', {
      method: 'GET',
    });

    const res = await getMyPosts(req);
    expect(res.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards HttpOnly access token on GET /api/community/posts/mine', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [],
          meta: {
            page: 1,
            limit: 20,
            totalItems: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'x-request-id': 'req-mine-1',
          },
        },
      ),
    );

    const req = new NextRequest('http://localhost:3000/api/community/posts/mine?kind=small_ad', {
      method: 'GET',
      headers: {
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=valid-access-token`,
      },
    });

    const res = await getMyPosts(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-request-id')).toBe('req-mine-1');
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/community/posts/mine');
    expect(url).toContain('kind=small_ad');
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer valid-access-token');
  });

  it('passes through 403 IDOR forbidden on PATCH without clearing auth cookies', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/forbidden',
          title: 'Forbidden',
          status: 403,
          detail: 'You do not own this community post.',
          instance: '/api/v1/community/posts/42',
          requestId: 'req-idor-403',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 403,
          headers: {
            'content-type': 'application/problem+json',
            'x-request-id': 'req-idor-403',
          },
        },
      ),
    );

    const req = new NextRequest('http://localhost:3000/api/community/posts/42', {
      method: 'PATCH',
      headers: {
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=valid-access-token`,
      },
      body: JSON.stringify({ title: 'Updated title here' }),
    });

    const res = await patchPost(req, { params: Promise.resolve({ id: '42' }) });
    expect(res.status).toBe(403);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('passes through 409 RFC 9457 conflict on illegal state transition (submit/archive)', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/conflict',
          title: 'Conflict',
          status: 409,
          detail: "Illegal community post status transition from 'archived' to 'pending_review'.",
          instance: '/api/v1/community/posts/7/submit',
          requestId: 'req-state-409',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 409,
          headers: {
            'content-type': 'application/problem+json',
            'x-request-id': 'req-state-409',
          },
        },
      ),
    );

    const req = new NextRequest('http://localhost:3000/api/community/posts/7/submit', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=valid-access-token`,
      },
    });

    const res = await submitPost(req, { params: Promise.resolve({ id: '7' }) });
    expect(res.status).toBe(409);
    expect(res.headers.get('x-request-id')).toBe('req-state-409');
    const body = (await res.json()) as { detail: string };
    expect(body.detail).toContain('Illegal community post status transition');
  });

  it('passes through 404 on DELETE /api/community/posts/[id] and validates archive ID param', async () => {
    const invalidReq = new NextRequest('http://localhost:3000/api/community/posts/abc/archive', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000' },
    });
    const invalidRes = await archivePost(invalidReq, { params: Promise.resolve({ id: 'abc' }) });
    expect(invalidRes.status).toBe(400);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://borsa.ro/problems/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Community post not found.',
          instance: '/api/v1/community/posts/999',
          requestId: 'req-404',
          timestamp: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 404,
          headers: { 'content-type': 'application/problem+json' },
        },
      ),
    );

    const delReq = new NextRequest('http://localhost:3000/api/community/posts/999', {
      method: 'DELETE',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${ACCESS_TOKEN_COOKIE_NAME}=valid-access-token`,
      },
    });
    const delRes = await deletePost(delReq, { params: Promise.resolve({ id: '999' }) });
    expect(delRes.status).toBe(404);
  });

  it('supports public abuse report submission with same-origin CSRF validation', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 5,
          targetType: 'community_post',
          targetId: 12,
          reporterId: null,
          reason: 'spam',
          details: 'Spam promotional link',
          status: 'open',
          reviewedById: null,
          reviewedAt: null,
          resolutionNote: null,
          version: 1,
          createdAt: '2026-12-30T20:00:00.000Z',
          updatedAt: '2026-12-30T20:00:00.000Z',
        }),
        {
          status: 201,
          headers: { 'content-type': 'application/json', 'x-request-id': 'req-rep-1' },
        },
      ),
    );

    const req = new NextRequest('http://localhost:3000/api/community/reports', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        targetType: 'community_post',
        targetId: 12,
        reason: 'spam',
        details: 'Spam promotional link',
      }),
    });

    const res = await createReport(req);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { id: number; status: string };
    expect(body.id).toBe(5);
    expect(body.status).toBe('open');
  });
});
