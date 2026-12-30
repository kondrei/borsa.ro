'use client';

import type { BusinessListingResponse, BusinessType, PaginationMeta } from '@borsa/shared';
import { Building2, List, Map as MapIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { buttonClassName } from '@/components/ui/button';
import { GlassPanel } from '@/components/ui/glass-panel';
import {
  buildDirectoryHref,
  type BoundingBox,
  type DirectoryFilterState,
} from '@/lib/directory/query-params';
import type { ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { BusinessCard, type BusinessCardLabels } from './business-card';
import type { DirectoryMapLabels, DirectoryMapPin } from './directory-map-client';

const DirectoryMapClient = dynamic(
  () => import('./directory-map-client').then((mod) => mod.DirectoryMapClient),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full animate-pulse rounded-2xl border border-white/10 bg-[var(--bg-surface)]" />
    ),
  },
);

export interface DirectoryExplorerLabels {
  readonly listViewLabel: string;
  readonly mapViewLabel: string;
  readonly viewToggleLabel: string;
  readonly emptyTitle: string;
  readonly emptyDetail: string;
  readonly clearFilters: string;
  readonly unavailableTitle: string;
  readonly unavailableDetail: string;
  readonly paginationPrevious: string;
  readonly paginationNext: string;
  readonly paginationPageOf: string;
  readonly paginationNavLabel: string;
  readonly businessTypes: Record<BusinessType, string>;
  readonly card: Omit<BusinessCardLabels, 'typeLabel'>;
  readonly map: DirectoryMapLabels;
}

export interface DirectoryExplorerProps {
  locale: ContentLocale;
  businesses: readonly BusinessListingResponse[] | null;
  meta: PaginationMeta | null;
  filterState: DirectoryFilterState;
  labels: DirectoryExplorerLabels;
}

export function DirectoryExplorer({
  locale,
  businesses,
  meta,
  filterState,
  labels,
}: Readonly<DirectoryExplorerProps>): ReactNode {
  const router = useRouter();
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  const pins = useMemo<readonly DirectoryMapPin[]>(() => {
    if (!businesses) {
      return [];
    }
    const items: DirectoryMapPin[] = [];
    for (const business of businesses) {
      const latitude = business.latitude ?? business.place?.latitude ?? null;
      const longitude = business.longitude ?? business.place?.longitude ?? null;
      if (latitude === null || longitude === null) {
        continue;
      }
      items.push({
        id: business.id,
        slug: business.slug,
        name: business.translation.name,
        typeLabel: labels.businessTypes[business.businessType],
        address: business.address,
        latitude,
        longitude,
        isFeatured: business.isFeatured,
      });
    }
    return items;
  }, [businesses, labels.businessTypes]);

  const handleSearchArea = useCallback(
    (bbox: BoundingBox): void => {
      const href = buildDirectoryHref(locale, {
        ...filterState,
        page: 1,
        bbox,
      });
      router.push(href, { scroll: false });
    },
    [filterState, locale, router],
  );

  const handleClearBounds = useCallback((): void => {
    const href = buildDirectoryHref(locale, {
      ...filterState,
      page: 1,
      bbox: undefined,
    });
    router.push(href, { scroll: false });
  }, [filterState, locale, router]);

  return (
    <div className="space-y-4">
      {/* Mobile / Tablet segmented toggle (hidden on lg+ split view) */}
      <div className="flex items-center justify-end lg:hidden">
        <div
          role="group"
          aria-label={labels.viewToggleLabel}
          className="alpine-glass inline-flex rounded-xl p-1"
        >
          <button
            type="button"
            onClick={() => setMobileView('list')}
            aria-pressed={mobileView === 'list'}
            data-testid="directory-view-list-btn"
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
              mobileView === 'list'
                ? 'bg-[var(--accent-alpine)] text-slate-950'
                : 'text-secondary hover:text-primary',
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.listViewLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileView('map')}
            aria-pressed={mobileView === 'map'}
            data-testid="directory-view-map-btn"
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
              mobileView === 'map'
                ? 'bg-[var(--accent-alpine)] text-slate-950'
                : 'text-secondary hover:text-primary',
            )}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.mapViewLabel}</span>
          </button>
        </div>
      </div>

      {/* Single responsive split grid (no duplicated card lists) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={cn('lg:col-span-7', mobileView === 'map' ? 'hidden lg:block' : 'block')}>
          {businesses === null ? (
            <GlassPanel padding="lg" className="text-center">
              <p className="font-display text-lg font-semibold text-primary">
                {labels.unavailableTitle}
              </p>
              <p className="mt-1 text-sm text-secondary">{labels.unavailableDetail}</p>
            </GlassPanel>
          ) : businesses.length === 0 ? (
            <GlassPanel padding="lg" className="flex flex-col items-center text-center">
              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
              >
                <Building2 className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-semibold text-primary">
                {labels.emptyTitle}
              </h2>
              <p className="mt-1 max-w-md text-sm text-secondary">{labels.emptyDetail}</p>
              <Link
                href={`/${locale}/firme`}
                className={buttonClassName('glass', 'sm', 'mt-5 rounded-xl text-primary')}
              >
                {labels.clearFilters}
              </Link>
            </GlassPanel>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {businesses.map((business) => (
                  <BusinessCard
                    key={business.id}
                    business={business}
                    locale={locale}
                    isHighlighted={highlightedId === business.id}
                    onHoverChange={setHighlightedId}
                    labels={{
                      ...labels.card,
                      typeLabel: labels.businessTypes[business.businessType],
                    }}
                  />
                ))}
              </div>

              {meta && meta.totalPages > 1 ? (
                <nav
                  aria-label={labels.paginationNavLabel}
                  className="flex items-center justify-between gap-4 border-t border-white/10 pt-5"
                >
                  {meta.hasPreviousPage ? (
                    <Link
                      href={buildDirectoryHref(locale, { ...filterState, page: meta.page - 1 })}
                      className={buttonClassName('glass', 'sm', 'rounded-xl text-primary')}
                    >
                      {labels.paginationPrevious}
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      className={buttonClassName(
                        'glass',
                        'sm',
                        'pointer-events-none rounded-xl opacity-40 text-muted',
                      )}
                    >
                      {labels.paginationPrevious}
                    </span>
                  )}

                  <p className="text-xs sm:text-sm font-medium text-secondary tabular-nums">
                    {labels.paginationPageOf} {meta.page} / {meta.totalPages}
                  </p>

                  {meta.hasNextPage ? (
                    <Link
                      href={buildDirectoryHref(locale, { ...filterState, page: meta.page + 1 })}
                      className={buttonClassName('glass', 'sm', 'rounded-xl text-primary')}
                    >
                      {labels.paginationNext}
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      className={buttonClassName(
                        'glass',
                        'sm',
                        'pointer-events-none rounded-xl opacity-40 text-muted',
                      )}
                    >
                      {labels.paginationNext}
                    </span>
                  )}
                </nav>
              ) : null}
            </div>
          )}
        </div>

        <div className={cn('lg:col-span-5', mobileView === 'list' ? 'hidden lg:block' : 'block')}>
          <div className="h-[62dvh] min-h-[380px] lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)]">
            <DirectoryMapClient
              locale={locale}
              pins={pins}
              activeBbox={filterState.bbox}
              highlightedId={highlightedId}
              labels={labels.map}
              onSearchArea={handleSearchArea}
              onClearBounds={handleClearBounds}
              onPinHover={setHighlightedId}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
