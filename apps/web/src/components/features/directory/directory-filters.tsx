'use client';

import { BUSINESS_TYPES, type BusinessType } from '@borsa/shared';
import { MapPinOff, ShieldCheck, Star, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { GlassPanel } from '@/components/ui/glass-panel';
import { buildDirectoryHref, type DirectoryFilterState } from '@/lib/directory/query-params';
import type { ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface DirectoryFiltersLabels {
  readonly filtersLabel: string;
  readonly categoriesLabel: string;
  readonly allTypes: string;
  readonly featuredOnly: string;
  readonly verifiedOnly: string;
  readonly clearFilters: string;
  readonly clearBounds: string;
  readonly activeBoundsNotice: string;
  readonly resultsCountLabel: string;
  readonly businessTypes: Record<BusinessType, string>;
}

export interface DirectoryFiltersProps {
  locale: ContentLocale;
  state: DirectoryFilterState;
  totalItems: number | null;
  labels: DirectoryFiltersLabels;
}

export function DirectoryFilters({
  locale,
  state,
  totalItems,
  labels,
}: Readonly<DirectoryFiltersProps>): ReactNode {
  const hasFilters = Boolean(
    state.businessType || state.isFeatured || state.isVerified || state.bbox || state.placeId,
  );

  const toggleFeaturedHref = buildDirectoryHref(locale, {
    ...state,
    page: 1,
    isFeatured: state.isFeatured ? undefined : true,
  });

  const toggleVerifiedHref = buildDirectoryHref(locale, {
    ...state,
    page: 1,
    isVerified: state.isVerified ? undefined : true,
  });

  const clearBoundsHref = buildDirectoryHref(locale, {
    ...state,
    page: 1,
    bbox: undefined,
  });

  return (
    <GlassPanel padding="md" aria-label={labels.filtersLabel} className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {labels.categoriesLabel}
          </p>
          {totalItems !== null ? (
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-secondary tabular-nums">
              {totalItems} {labels.resultsCountLabel}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {state.bbox ? (
            <Link
              href={clearBoundsHref}
              scroll={false}
              data-testid="clear-bbox-link"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-400/25"
            >
              <MapPinOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{labels.clearBounds}</span>
            </Link>
          ) : null}

          {hasFilters ? (
            <Link
              href={`/${locale}/firme`}
              scroll={false}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-white/10 hover:text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{labels.clearFilters}</span>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Category pills: horizontally scrollable on narrow mobile, wrapping cleanly on tablet/desktop */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <Link
          href={buildDirectoryHref(locale, { ...state, page: 1, businessType: undefined })}
          scroll={false}
          className={cn(
            'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
            !state.businessType
              ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
              : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
          )}
        >
          {labels.allTypes}
        </Link>

        {BUSINESS_TYPES.map((type) => {
          const isActive = state.businessType === type;
          return (
            <Link
              key={type}
              href={buildDirectoryHref(locale, { ...state, page: 1, businessType: type })}
              scroll={false}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                isActive
                  ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                  : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
              )}
            >
              {labels.businessTypes[type]}
            </Link>
          );
        })}
      </div>

      {/* Quick toggles */}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <Link
          href={toggleFeaturedHref}
          scroll={false}
          data-testid="toggle-featured-filter"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            state.isFeatured
              ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
              : 'border-white/12 bg-white/[0.04] text-secondary hover:bg-white/10 hover:text-primary',
          )}
        >
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{labels.featuredOnly}</span>
        </Link>

        <Link
          href={toggleVerifiedHref}
          scroll={false}
          data-testid="toggle-verified-filter"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            state.isVerified
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border-white/12 bg-white/[0.04] text-secondary hover:bg-white/10 hover:text-primary',
          )}
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{labels.verifiedOnly}</span>
        </Link>

        {state.bbox ? (
          <span className="ml-auto text-[11px] text-sky-300/90 tabular-nums">
            {labels.activeBoundsNotice}
          </span>
        ) : null}
      </div>
    </GlassPanel>
  );
}
