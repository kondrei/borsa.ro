import { afterEach, describe, expect, it, vi } from 'vitest';
import { getConditionsOverview, listPublishedArticles, resolveArticleBySlug } from '@/lib/api';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('Conditions & Content API Data Layer', () => {
  it('returns parsed overview from GET /api/v1/conditions and degrades cleanly on network failure', async () => {
    const payload = {
      timezone: 'Europe/Bucharest',
      generatedAt: '2026-12-29T12:00:00.000Z',
      items: [
        {
          id: 1,
          kind: 'road_prislop',
          severity: 'normal',
          source: 'upstream',
          summaryRo: 'Carosabil curățat',
          summaryEn: 'Cleared road',
          summaryIt: 'Strada pulita',
          payload: { temperatureC: -4, roadOpen: true, chainsRequired: false },
          fetchedAt: '2026-12-29T11:55:00.000Z',
          expiresAt: '2026-12-29T12:25:00.000Z',
          isStale: false,
          isManualOverride: false,
          overrideReason: null,
          overriddenByUserId: null,
          lastError: null,
          updatedAt: '2026-12-29T11:55:00.000Z',
        },
      ],
    };

    globalThis.fetch = vi.fn(
      async () =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'content-type': 'application/json', 'x-request-id': 'req-cond-1' },
        }),
    ) as typeof fetch;

    const okResult = await getConditionsOverview({ baseUrl: 'http://api.test' });
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.data.items).toHaveLength(1);
    }

    globalThis.fetch = vi.fn(async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;

    const errResult = await getConditionsOverview({ baseUrl: 'http://api.test' });
    expect(errResult.ok).toBe(false);
  });

  it('resolves SlugRedirect (301 metadata) and 404 not_found from GET /api/v1/articles/by-slug/:slug', async () => {
    globalThis.fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            kind: 'redirect',
            statusCode: 301,
            fromSlug: 'old-slug',
            toSlug: 'new-canonical-slug',
            location: '/api/v1/articles/by-slug/new-canonical-slug',
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json', 'x-request-id': 'req-redir-1' },
          },
        ),
    ) as typeof fetch;

    const redirectResult = await resolveArticleBySlug('old-slug', 'ro', {
      baseUrl: 'http://api.test',
    });
    expect(redirectResult.status).toBe('redirect');
    if (redirectResult.status === 'redirect') {
      expect(redirectResult.toSlug).toBe('new-canonical-slug');
    }

    globalThis.fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            type: 'https://borsa.ro/problems/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Article not found',
            instance: '/api/v1/articles/by-slug/missing-article',
            requestId: 'req-404',
            timestamp: '2026-12-29T12:00:00.000Z',
          }),
          {
            status: 404,
            headers: { 'content-type': 'application/problem+json', 'x-request-id': 'req-404' },
          },
        ),
    ) as typeof fetch;

    const missingResult = await resolveArticleBySlug('missing-article', 'en', {
      baseUrl: 'http://api.test',
    });
    expect(missingResult.status).toBe('not_found');
  });

  it('passes categorySlug and tagSlug query params to GET /api/v1/articles', async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL) =>
        new Response(
          JSON.stringify({
            items: [],
            meta: {
              page: 1,
              limit: 12,
              totalItems: 0,
              totalPages: 0,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
    );
    globalThis.fetch = fetchMock as typeof fetch;

    const result = await listPublishedArticles(
      { locale: 'en', page: 2, limit: 12, categorySlug: 'trasee', tagSlug: 'muntii-rodnei' },
      { baseUrl: 'http://api.test' },
    );

    expect(result?.items).toEqual([]);
    const calledUrl = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(calledUrl).toContain('categorySlug=trasee');
    expect(calledUrl).toContain('tagSlug=muntii-rodnei');
    expect(calledUrl).toContain('locale=en');
    expect(calledUrl).toContain('page=2');
  });
});
