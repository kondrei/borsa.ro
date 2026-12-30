import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ArticleResponse } from '@borsa/shared';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const imageRenderCalls: Array<{ src: string; priority: boolean }> = [];

vi.mock('next/image', () => ({
  default: (props: { src: string; alt: string; priority?: boolean }) => {
    imageRenderCalls.push({ src: String(props.src), priority: Boolean(props.priority) });
    return (
      <img
        src={String(props.src)}
        alt={props.alt}
        data-priority={String(Boolean(props.priority))}
      />
    );
  },
}));

const getConditionsOverviewMock = vi.fn();
const listPublishedArticlesMock = vi.fn();

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    getConditionsOverview: (...args: unknown[]) => getConditionsOverviewMock(...args),
    listPublishedArticles: (...args: unknown[]) => listPublishedArticlesMock(...args),
  };
});

import HomePage from '@/app/[locale]/page';

function makeArticle(id: number): ArticleResponse {
  return {
    id,
    slug: `ghid-${id}`,
    status: 'published',
    authorId: 1,
    category: null,
    coverMediaId: null,
    tags: [],
    requestedLocale: 'ro',
    resolvedLocale: 'ro',
    isFallbackLocale: false,
    availableLocales: ['ro'],
    translation: {
      id: id * 10,
      locale: 'ro',
      title: `Ghid ${id}`,
      excerpt: `Rezumat ${id}`,
      body: 'Conținut editorial din Borșa.',
      seoTitle: null,
      seoDescription: null,
      createdAt: '2026-05-01T10:00:00.000Z',
      updatedAt: '2026-05-02T10:00:00.000Z',
    },
    publishedAt: '2026-05-01T12:00:00.000Z',
    archivedAt: null,
    version: 1,
    createdAt: '2026-05-01T10:00:00.000Z',
    updatedAt: '2026-05-02T10:00:00.000Z',
  };
}

describe('Public layout decoupling & single-hero LCP priority', () => {
  it('decouples LocaleLayout from cookies() and getServerSession()', () => {
    const layoutSource = readFileSync(
      resolve(process.cwd(), 'src/app/[locale]/layout.tsx'),
      'utf8',
    );
    expect(layoutSource).not.toMatch(/getServerSession/);
    expect(layoutSource).not.toMatch(/next\/headers/);
    expect(layoutSource).not.toMatch(/cookies\(/);
    expect(layoutSource).not.toMatch(/initialUser/);
  });

  it('sets priority={true} exclusively on the single AtmosphericHero image on HomePage', async () => {
    imageRenderCalls.length = 0;
    getConditionsOverviewMock.mockResolvedValue({
      ok: false,
      error: null,
      detail: '',
      requestId: 'r1',
    });
    listPublishedArticlesMock.mockResolvedValue({
      items: [makeArticle(1), makeArticle(2), makeArticle(3), makeArticle(4)],
      meta: {
        page: 1,
        limit: 4,
        totalItems: 4,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    const element = await HomePage({
      params: Promise.resolve({ locale: 'ro' }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    const priorityImages = imageRenderCalls.filter((call) => call.priority);
    expect(priorityImages).toHaveLength(1);
    expect(imageRenderCalls.length).toBeGreaterThan(1);
  });
});
