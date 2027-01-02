import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, ApiProblemError, getHealth } from '@/lib/api';

describe('apiFetch and RFC 9457 error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('propagates x-request-id and parses JSON responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'x-request-id': 'req-server-123',
        },
      }),
    );

    const result = await apiFetch<{ status: string }>('/api/v1/health', {
      baseUrl: 'http://localhost:3001',
      requestId: 'req-client-123',
    });

    expect(result.status).toBe(200);
    expect(result.data).toEqual({ status: 'ok' });
    expect(result.requestId).toBe('req-server-123');

    const [requestedUrl, init] = fetchMock.mock.calls[0] ?? [];
    expect(requestedUrl).toBe('http://localhost:3001/api/v1/health');
    const headers = new Headers(init?.headers);
    expect(headers.get('x-request-id')).toBe('req-client-123');
    expect(headers.get('accept')).toBe('application/json');
  });

  it('supports relative same-origin BFF URLs when baseUrl is empty', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 42 }), {
        status: 201,
        headers: {
          'content-type': 'application/json',
        },
      }),
    );

    const result = await apiFetch<{ id: number }>('/api/manage/businesses', {
      method: 'POST',
      baseUrl: '',
      query: { locale: 'ro', draft: true, unused: undefined },
      body: { slug: 'cofetarie' },
    });

    expect(result.status).toBe(201);
    expect(result.data).toEqual({ id: 42 });

    const [requestedUrl] = fetchMock.mock.calls[0] ?? [];
    expect(requestedUrl).toBe('/api/manage/businesses?locale=ro&draft=true');
  });

  it('parses RFC 9457 Problem Details into ApiProblemError with field errors and Retry-After', async () => {
    const problemPayload = {
      type: 'https://borsa.ro/problems/too-many-requests',
      title: 'Too Many Requests',
      status: 429,
      detail: 'Rate limit exceeded for this endpoint.',
      instance: '/api/v1/health',
      requestId: 'req-429-abc',
      timestamp: '2026-12-28T19:00:00.000Z',
      errors: [{ field: 'ip', message: 'Slow down', code: 'rate_limit' }],
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(problemPayload), {
        status: 429,
        headers: {
          'content-type': 'application/problem+json',
          'retry-after': '45',
          'x-request-id': 'req-429-abc',
        },
      }),
    );

    let caughtError: unknown;
    try {
      await apiFetch('/api/v1/health', { baseUrl: 'http://localhost:3001' });
    } catch (error: unknown) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(ApiProblemError);
    if (caughtError instanceof ApiProblemError) {
      expect(caughtError.status).toBe(429);
      expect(caughtError.title).toBe('Too Many Requests');
      expect(caughtError.detail).toBe('Rate limit exceeded for this endpoint.');
      expect(caughtError.requestId).toBe('req-429-abc');
      expect(caughtError.retryAfterSeconds).toBe(45);
      expect(caughtError.isRateLimited()).toBe(true);
      expect(caughtError.errors).toHaveLength(1);
    }
  });

  it('synthesizes ApiProblemError when upstream returns non-RFC-9457 error payload', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Bad Gateway', {
        status: 502,
        statusText: 'Bad Gateway',
        headers: {
          'content-type': 'text/plain',
        },
      }),
    );

    await expect(
      apiFetch('/api/v1/health', {
        baseUrl: 'http://localhost:3001',
        requestId: 'req-fallback-1',
      }),
    ).rejects.toMatchObject({
      name: 'ApiProblemError',
      status: 502,
      title: 'Bad Gateway',
      requestId: 'req-fallback-1',
    });
  });

  it('returns offline state gracefully in getHealth when backend is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('fetch failed'));

    const health = await getHealth({}, { baseUrl: 'http://localhost:3001' });

    expect(health.state).toBe('offline');
    if (health.state === 'offline') {
      expect(health.detail).toContain('fetch failed');
    }
  });
});
