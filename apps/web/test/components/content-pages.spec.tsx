import type { ArticleResponse, CategoryResponse, TagResponse } from '@borsa/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArticleBody, ContentFilters } from '@/components/features/content';
import { getDictionary } from '@/lib/i18n';

const permanentRedirectMock = vi.fn((_url: string) => {
  throw new Error('NEXT_PERMANENT_REDIRECT');
});
const notFoundMock = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});

vi.mock('next/navigation', () => ({
  permanentRedirect: (url: string) => permanentRedirectMock(url),
  notFound: () => notFoundMock(),
}));

const resolveArticleBySlugMock = vi.fn();
const listPublishedArticlesMock = vi.fn();
const getConditionsOverviewMock = vi.fn();

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    resolveArticleBySlug: (...args: unknown[]) => resolveArticleBySlugMock(...args),
    listPublishedArticles: (...args: unknown[]) => listPublishedArticlesMock(...args),
    getConditionsOverview: (...args: unknown[]) => getConditionsOverviewMock(...args),
  };
});

import ArticleDetailPage from '@/app/[locale]/ghid/[slug]/page';

const SAMPLE_ARTICLE: ArticleResponse = {
  id: 42,
  slug: 'cascada-cailor-borsa',
  status: 'published',
  authorId: 1,
  category: {
    id: 3,
    slug: 'trasee',
    nameRo: 'Trasee Montane',
    nameEn: 'Mountain Trails',
    nameIt: 'Sentieri Alpini',
    descriptionRo: 'Trasee marcate în Munții Rodnei',
    sortOrder: 1,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  },
  coverMediaId: null,
  tags: [
    {
      id: 9,
      slug: 'muntii-rodnei',
      name: 'Munții Rodnei',
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    },
  ],
  requestedLocale: 'en',
  resolvedLocale: 'ro',
  isFallbackLocale: true,
  availableLocales: ['ro'],
  translation: {
    id: 100,
    locale: 'ro',
    title: 'Cascada Cailor din Borșa',
    excerpt: 'Ghid complet pentru traseul spre Cascada Cailor.',
    body: '## Traseu recomandat\n\nPornirea se face din Complexul Turistic Borșa.',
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

beforeEach(() => {
  permanentRedirectMock.mockClear();
  notFoundMock.mockClear();
  resolveArticleBySlugMock.mockReset();
  listPublishedArticlesMock.mockReset();
  getConditionsOverviewMock.mockReset();
});

describe('ArticleDetailPage SlugRedirect, 404 & ro-fallback', () => {
  it('calls permanentRedirect on legacy SlugRedirect', async () => {
    resolveArticleBySlugMock.mockResolvedValue({
      status: 'redirect',
      fromSlug: 'old-cascada-slug',
      toSlug: 'cascada-cailor-borsa',
      location: '/api/v1/articles/by-slug/cascada-cailor-borsa',
      requestId: 'req-1',
    });

    await expect(
      ArticleDetailPage({
        params: Promise.resolve({ locale: 'ro', slug: 'old-cascada-slug' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_PERMANENT_REDIRECT');

    expect(permanentRedirectMock).toHaveBeenCalledWith('/ro/ghid/cascada-cailor-borsa');
  });

  it('guards against self-redirect loops by calling notFound()', async () => {
    resolveArticleBySlugMock.mockResolvedValue({
      status: 'redirect',
      fromSlug: 'loop-slug',
      toSlug: 'loop-slug',
      location: '/api/v1/articles/by-slug/loop-slug',
      requestId: 'req-loop',
    });

    await expect(
      ArticleDetailPage({
        params: Promise.resolve({ locale: 'ro', slug: 'loop-slug' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFoundMock).toHaveBeenCalledTimes(1);
    expect(permanentRedirectMock).not.toHaveBeenCalled();
  });

  it('calls notFound() when API returns 404', async () => {
    resolveArticleBySlugMock.mockResolvedValue({
      status: 'not_found',
      requestId: 'req-404',
    });

    await expect(
      ArticleDetailPage({
        params: Promise.resolve({ locale: 'en', slug: 'does-not-exist' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it('renders ro fallback banner when viewing en article with isFallbackLocale=true', async () => {
    resolveArticleBySlugMock.mockResolvedValue({
      status: 'found',
      article: SAMPLE_ARTICLE,
      requestId: 'req-ok',
    });
    getConditionsOverviewMock.mockResolvedValue({
      ok: false,
      error: null,
      detail: 'offline',
      requestId: 'req-c',
    });
    listPublishedArticlesMock.mockResolvedValue({
      items: [],
      meta: {
        page: 1,
        limit: 4,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    const element = await ArticleDetailPage({
      params: Promise.resolve({ locale: 'en', slug: 'cascada-cailor-borsa' }),
      searchParams: Promise.resolve({}),
    });

    render(element);
    expect(screen.getByTestId('fallback-locale-banner')).toBeInTheDocument();
    expect(screen.getByText('Displayed in Romanian')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cascada Cailor din Borșa');
  });
});

describe('<ContentFilters> & <ArticleBody>', () => {
  it('renders category and tag filter links and clear button when active', () => {
    const dictionary = getDictionary('ro');
    const categories: CategoryResponse[] = SAMPLE_ARTICLE.category ? [SAMPLE_ARTICLE.category] : [];
    const tags: TagResponse[] = [...SAMPLE_ARTICLE.tags];

    render(
      <ContentFilters
        locale="ro"
        labels={{
          categoriesLabel: dictionary.content.categoriesLabel,
          tagsLabel: dictionary.content.tagsLabel,
          clearFilters: dictionary.content.clearFilters,
          allCategories: dictionary.content.allCategories,
          allTags: dictionary.content.allTags,
          showMore: dictionary.content.showMore,
          showLess: dictionary.content.showLess,
        }}
        categories={categories}
        tags={tags}
        activeCategorySlug="trasee"
      />,
    );

    expect(screen.getByText('Trasee Montane')).toHaveAttribute('href', '/ro/ghid?category=trasee');
    expect(screen.getByText('Munții Rodnei')).toHaveAttribute(
      'href',
      '/ro/ghid?category=trasee&tag=muntii-rodnei',
    );
    expect(screen.getByText(dictionary.content.clearFilters)).toHaveAttribute('href', '/ro/ghid');
    expect(screen.queryByTestId('categories-load-more')).not.toBeInTheDocument();
    expect(screen.queryByTestId('tags-load-more')).not.toBeInTheDocument();
  });

  it('truncates long category and tag lists with load more / show less and keeps active items visible', () => {
    const dictionary = getDictionary('ro');
    const categories: CategoryResponse[] = Array.from({ length: 14 }, (_, index) => ({
      id: index + 1,
      slug: `category-${index + 1}`,
      nameRo: `Categoria ${index + 1}`,
      nameEn: `Category ${index + 1}`,
      nameIt: `Categoria ${index + 1}`,
      descriptionRo: null,
      sortOrder: index + 1,
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    }));
    const tags: TagResponse[] = Array.from({ length: 16 }, (_, index) => ({
      id: index + 1,
      slug: `tag-${index + 1}`,
      name: `Eticheta ${index + 1}`,
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    }));

    render(
      <ContentFilters
        locale="ro"
        labels={{
          categoriesLabel: dictionary.content.categoriesLabel,
          tagsLabel: dictionary.content.tagsLabel,
          clearFilters: dictionary.content.clearFilters,
          allCategories: dictionary.content.allCategories,
          allTags: dictionary.content.allTags,
          showMore: dictionary.content.showMore,
          showLess: dictionary.content.showLess,
        }}
        categories={categories}
        tags={tags}
        activeCategorySlug="category-13"
        activeTagSlug="tag-15"
        initialCategoriesLimit={4}
        initialTagsLimit={5}
        loadMoreStep={6}
      />,
    );

    // Initial categories: first 4 + active category-13 => 5 visible, 9 remaining
    expect(screen.getByText('Categoria 1')).toBeInTheDocument();
    expect(screen.getByText('Categoria 4')).toBeInTheDocument();
    expect(screen.queryByText('Categoria 5')).not.toBeInTheDocument();
    expect(screen.getByText('Categoria 13')).toBeInTheDocument();
    expect(screen.getByTestId('categories-load-more')).toHaveTextContent(
      `${dictionary.content.showMore} (+9)`,
    );

    // Initial tags: first 5 + active tag-15 => 6 visible, 10 remaining
    expect(screen.getByText('Eticheta 1')).toBeInTheDocument();
    expect(screen.getByText('Eticheta 5')).toBeInTheDocument();
    expect(screen.queryByText('Eticheta 6')).not.toBeInTheDocument();
    expect(screen.getByText('Eticheta 15')).toBeInTheDocument();
    expect(screen.getByTestId('tags-load-more')).toHaveTextContent(
      `${dictionary.content.showMore} (+10)`,
    );

    // Click load more for categories (+6 => limit 10 + active 13 => 11 visible, 3 remaining)
    fireEvent.click(screen.getByTestId('categories-load-more'));
    expect(screen.getByText('Categoria 10')).toBeInTheDocument();
    expect(screen.queryByText('Categoria 11')).not.toBeInTheDocument();
    expect(screen.getByTestId('categories-load-more')).toHaveTextContent(
      `${dictionary.content.showMore} (+3)`,
    );
    expect(screen.getByTestId('categories-show-less')).toBeInTheDocument();

    // Click load more again => all 14 categories visible, load more disappears
    fireEvent.click(screen.getByTestId('categories-load-more'));
    expect(screen.getByText('Categoria 14')).toBeInTheDocument();
    expect(screen.queryByTestId('categories-load-more')).not.toBeInTheDocument();

    // Click show less => collapses back to initial limit (plus active item)
    fireEvent.click(screen.getByTestId('categories-show-less'));
    expect(screen.queryByText('Categoria 5')).not.toBeInTheDocument();
    expect(screen.getByText('Categoria 13')).toBeInTheDocument();
    expect(screen.getByTestId('categories-load-more')).toHaveTextContent(
      `${dictionary.content.showMore} (+9)`,
    );
    expect(screen.queryByTestId('categories-show-less')).not.toBeInTheDocument();

    // Click load more for tags (+6 => limit 11 + active 15 => 12 visible, 4 remaining)
    fireEvent.click(screen.getByTestId('tags-load-more'));
    expect(screen.getByText('Eticheta 11')).toBeInTheDocument();
    expect(screen.queryByText('Eticheta 12')).not.toBeInTheDocument();
    expect(screen.getByTestId('tags-show-less')).toBeInTheDocument();
  });

  it('safely renders structured markdown and strips unsafe javascript: links', () => {
    const { container } = render(
      <ArticleBody
        body={
          '## Titlu\n\nText cu **accent** și [link rău](javascript:alert(1)) și [link bun](https://borsa.ro).'
        }
      />,
    );

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Titlu');
    const anchors = container.querySelectorAll('a');
    expect(anchors).toHaveLength(1);
    expect(anchors[0]?.getAttribute('href')).toBe('https://borsa.ro/');
  });
});
