import type { SearchResultItem } from '@borsa/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchBarClient, SearchResultCard } from '@/components/features/search';
import { getSearchDictionary } from '@/lib/i18n';
import {
  buildSearchPageHref,
  parseSearchPageParams,
  resolveSearchResultHref,
} from '@/lib/search/query-params';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

const roSearch = getSearchDictionary('ro');

describe('Romanian FTS Search — Diacritics, Facets & Result Links', () => {
  it('encodes and parses Romanian diacritic queries cleanly (pârtie, Borșa, Cascada)', () => {
    const href = buildSearchPageHref('ro', {
      q: 'pârtie Borșa Cascada',
      types: ['article', 'business'],
      page: 2,
    });
    expect(href).toContain('q=p%C3%A2rtie+Bor%C8%99a+Cascada');
    expect(href).toContain('types=article%2Cbusiness');
    expect(href).toContain('page=2');

    const parsed = parseSearchPageParams({
      q: '  pârtie Borșa  ',
      types: 'article,invalid,event',
      page: '3',
    });
    expect(parsed).toEqual({
      q: 'pârtie Borșa',
      types: ['article', 'event'],
      page: 3,
    });
  });

  it('syncs search submit and entity-type facet chips to the URL', () => {
    pushMock.mockReset();

    render(
      <SearchBarClient
        locale="ro"
        initialQuery="Borșa"
        activeTypes={[]}
        labels={{
          form: roSearch.form,
          entityTypes: roSearch.entityTypes,
        }}
      />,
    );

    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'Cascada Cailor' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);

    expect(pushMock).toHaveBeenCalledWith('/ro/cautare?q=Cascada+Cailor');

    fireEvent.click(screen.getByRole('button', { name: roSearch.entityTypes.business }));
    expect(pushMock).toHaveBeenCalledWith('/ro/cautare?q=Cascada+Cailor&types=business');
  });

  it('renders canonical localized links for article, business, and event results', () => {
    const items: readonly SearchResultItem[] = [
      {
        type: 'article',
        id: 1,
        slug: 'cascada-cailor',
        title: 'Ghid Cascada Cailor',
        snippet: 'Traseu montan spectaculos din Borșa.',
        locale: 'ro',
        rank: 0.9,
        publishedAt: '2026-12-01T10:00:00.000Z',
        startsAt: null,
        category: 'Trasee',
      },
      {
        type: 'business',
        id: 2,
        slug: 'pensiunea-rodna',
        title: 'Pensiunea Rodna',
        snippet: 'Cazare tradițională lângă pârtie.',
        locale: 'ro',
        rank: 0.8,
        publishedAt: null,
        startsAt: null,
        category: 'accommodation',
      },
      {
        type: 'event',
        id: 3,
        slug: 'serbarile-zapezii',
        title: 'Serbările Zăpezii Borșa',
        snippet: 'Concert și concursuri de schi.',
        locale: 'ro',
        rank: 0.7,
        publishedAt: null,
        startsAt: '2027-01-15T10:00:00.000Z',
        category: 'festival',
      },
    ];

    expect(resolveSearchResultHref('ro', items[0] as SearchResultItem)).toBe(
      '/ro/ghid/cascada-cailor',
    );
    expect(resolveSearchResultHref('en', items[1] as SearchResultItem)).toBe(
      '/en/firme/pensiunea-rodna',
    );
    expect(resolveSearchResultHref('it', items[2] as SearchResultItem)).toBe(
      '/it/evenimente/serbarile-zapezii',
    );

    render(
      <>
        {items.map((item) => (
          <SearchResultCard
            key={`${item.type}-${item.id}`}
            locale="ro"
            item={item}
            labels={{
              entityTypes: roSearch.entityTypes,
              openResult: roSearch.results.openResult,
            }}
          />
        ))}
      </>,
    );

    expect(screen.getByRole('link', { name: 'Ghid Cascada Cailor' })).toHaveAttribute(
      'href',
      '/ro/ghid/cascada-cailor',
    );
    expect(screen.getByRole('link', { name: 'Pensiunea Rodna' })).toHaveAttribute(
      'href',
      '/ro/firme/pensiunea-rodna',
    );
    expect(screen.getByRole('link', { name: 'Serbările Zăpezii Borșa' })).toHaveAttribute(
      'href',
      '/ro/evenimente/serbarile-zapezii',
    );
  });
});
