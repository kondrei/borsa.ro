import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { BusinessListingResponse, PaginationMeta } from '@borsa/shared';
import { DirectoryExplorer } from '@/components/features/directory';
import {
  buildDirectoryHref,
  parseBoundingBox,
  parseDirectoryFilterState,
  toListBusinessesQuery,
} from '@/lib/directory/query-params';
import { getDictionary } from '@/lib/i18n';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('next/dynamic', () => ({
  default: () => {
    return function MockMap(props: {
      onSearchArea: (bbox: {
        minLat: number;
        maxLat: number;
        minLng: number;
        maxLng: number;
      }) => void;
    }) {
      return (
        <button
          type="button"
          data-testid="mock-search-this-area"
          onClick={() =>
            props.onSearchArea({
              minLat: 47.61,
              maxLat: 47.69,
              minLng: 24.61,
              maxLng: 24.71,
            })
          }
        >
          Search this area
        </button>
      );
    };
  },
}));

const SAMPLE_BUSINESS: BusinessListingResponse = {
  id: 1,
  slug: 'pensiunea-rodna',
  status: 'published',
  businessType: 'accommodation',
  ownerId: null,
  place: null,
  coverMediaId: null,
  phone: '+40262342100',
  email: 'contact@pensiunea-rodna.ro',
  websiteUrl: 'https://pensiunea-rodna.ro',
  address: 'Str. Victoriei 42, Borșa',
  latitude: 47.6542,
  longitude: 24.6634,
  openingHours: null,
  priceTier: 2,
  isFeatured: true,
  isVerified: true,
  requestedLocale: 'ro',
  resolvedLocale: 'ro',
  isFallbackLocale: false,
  availableLocales: ['ro'],
  translation: {
    id: 10,
    locale: 'ro',
    name: 'Pensiunea Rodna',
    shortDescription: 'Cazare tradițională',
    description: 'Pensiune familială în Borșa.',
    seoTitle: null,
    seoDescription: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  publishedAt: '2026-12-01T10:00:00.000Z',
  archivedAt: null,
  version: 1,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const SAMPLE_META: PaginationMeta = {
  page: 1,
  limit: 12,
  totalItems: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

describe('Directory bounding-box & filter serialization', () => {
  it('parses valid bbox, businessType, isFeatured, and page params', () => {
    const state = parseDirectoryFilterState({
      page: '2',
      businessType: 'accommodation',
      isFeatured: 'true',
      minLat: '47.6123456',
      maxLat: '47.6987654',
      minLng: '24.6111111',
      maxLng: '24.7111111',
    });

    expect(state).toEqual({
      page: 2,
      businessType: 'accommodation',
      placeId: undefined,
      isFeatured: true,
      isVerified: undefined,
      bbox: {
        minLat: 47.61235,
        maxLat: 47.69877,
        minLng: 24.61111,
        maxLng: 24.71111,
      },
    });

    const apiQuery = toListBusinessesQuery('ro', state, 12);
    expect(apiQuery).toEqual({
      page: 2,
      limit: 12,
      locale: 'ro',
      businessType: 'accommodation',
      isFeatured: 'true',
      minLat: 47.61235,
      maxLat: 47.69877,
      minLng: 24.61111,
      maxLng: 24.71111,
    });
  });

  it('discards partial or inverted bounding boxes', () => {
    expect(
      parseBoundingBox({
        minLat: '47.6',
        maxLat: '47.7',
        minLng: '24.6',
      }),
    ).toBeUndefined();

    expect(
      parseBoundingBox({
        minLat: '47.8',
        maxLat: '47.6',
        minLng: '24.6',
        maxLng: '24.7',
      }),
    ).toBeUndefined();
  });

  it('serializes shareable directory URLs cleanly', () => {
    const href = buildDirectoryHref('en', {
      page: 1,
      businessType: 'restaurant',
      isFeatured: true,
      bbox: { minLat: 47.61, maxLat: 47.69, minLng: 24.61, maxLng: 24.71 },
    });

    expect(href).toBe(
      '/en/firme?businessType=restaurant&isFeatured=true&minLat=47.61&maxLat=47.69&minLng=24.61&maxLng=24.71',
    );
  });

  it('updates URL bounding-box params when "Search this area" triggers in DirectoryExplorer', () => {
    pushMock.mockReset();
    const dict = getDictionary('ro');

    render(
      <DirectoryExplorer
        locale="ro"
        businesses={[SAMPLE_BUSINESS]}
        meta={SAMPLE_META}
        filterState={{ page: 2, businessType: 'accommodation' }}
        labels={{
          listViewLabel: dict.directory.listViewLabel,
          mapViewLabel: dict.directory.mapViewLabel,
          viewToggleLabel: dict.directory.viewToggleLabel,
          emptyTitle: dict.directory.emptyTitle,
          emptyDetail: dict.directory.emptyDetail,
          clearFilters: dict.directory.clearFilters,
          unavailableTitle: dict.directory.unavailableTitle,
          unavailableDetail: dict.directory.unavailableDetail,
          paginationPrevious: dict.content.pagination.previous,
          paginationNext: dict.content.pagination.next,
          paginationPageOf: dict.content.pagination.pageOf,
          paginationNavLabel: dict.directory.paginationNavLabel,
          businessTypes: dict.directory.businessTypes,
          card: {
            featuredBadge: dict.directory.featuredBadge,
            verifiedBadge: dict.directory.verifiedBadge,
            openNowLabel: dict.directory.openingHours.openNow,
            closedNowLabel: dict.directory.openingHours.closedNow,
            unspecifiedHoursLabel: dict.directory.openingHours.unspecified,
            noCoordinatesLabel: dict.directory.noCoordinatesLabel,
          },
          map: {
            searchThisArea: dict.directory.searchThisArea,
            clearBounds: dict.directory.clearBounds,
            mapPopupCta: dict.directory.mapPopupCta,
            mapUnavailableTitle: dict.directory.mapUnavailableTitle,
            mapUnavailableDetail: dict.directory.mapUnavailableDetail,
            mapRegionLabel: dict.directory.mapRegionLabel,
            featuredBadge: dict.directory.featuredBadge,
          },
        }}
      />,
    );

    fireEvent.click(screen.getByTestId('mock-search-this-area'));

    expect(pushMock).toHaveBeenCalledWith(
      '/ro/firme?businessType=accommodation&minLat=47.61&maxLat=47.69&minLng=24.61&maxLng=24.71',
      { scroll: false },
    );
  });
});
