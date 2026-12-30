'use client';

import type { CategoryResponse, TagResponse } from '@borsa/shared';
import { ChevronDown, ChevronUp, Tag, X } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { GlassPanel } from '@/components/ui/glass-panel';
import type { ContentLocale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';
import { getLocalizedCategoryName } from './article-card';

export const DEFAULT_INITIAL_CATEGORIES = 8;
export const DEFAULT_INITIAL_TAGS = 10;
export const DEFAULT_LOAD_MORE_STEP = 10;

export interface ContentFiltersLabels {
  readonly categoriesLabel: string;
  readonly tagsLabel: string;
  readonly clearFilters: string;
  readonly allCategories: string;
  readonly allTags: string;
  readonly showMore: string;
  readonly showLess: string;
}

export interface ContentFiltersProps {
  locale: ContentLocale;
  labels: ContentFiltersLabels;
  categories: readonly CategoryResponse[];
  tags: readonly TagResponse[];
  activeCategorySlug?: string | undefined;
  activeTagSlug?: string | undefined;
  initialCategoriesLimit?: number | undefined;
  initialTagsLimit?: number | undefined;
  loadMoreStep?: number | undefined;
}

function buildGuidesFilterHref(
  locale: ContentLocale,
  categorySlug: string | undefined,
  tagSlug: string | undefined,
): string {
  const params = new URLSearchParams();
  if (categorySlug) {
    params.set('category', categorySlug);
  }
  if (tagSlug) {
    params.set('tag', tagSlug);
  }
  const qs = params.toString();
  return qs.length > 0 ? `/${locale}/ghid?${qs}` : `/${locale}/ghid`;
}

function selectVisibleItems<T extends { slug: string }>(
  items: readonly T[],
  visibleLimit: number,
  activeSlug: string | undefined,
): { visibleItems: readonly T[]; remainingCount: number } {
  const baseSlice = items.slice(0, visibleLimit);
  if (!activeSlug || baseSlice.some((item) => item.slug === activeSlug)) {
    return {
      visibleItems: baseSlice,
      remainingCount: Math.max(0, items.length - baseSlice.length),
    };
  }

  const activeItem = items.find((item) => item.slug === activeSlug);
  if (!activeItem) {
    return {
      visibleItems: baseSlice,
      remainingCount: Math.max(0, items.length - baseSlice.length),
    };
  }

  const visibleItems = [...baseSlice, activeItem];
  return {
    visibleItems,
    remainingCount: Math.max(0, items.length - visibleItems.length),
  };
}

export function ContentFilters({
  locale,
  labels,
  categories,
  tags,
  activeCategorySlug,
  activeTagSlug,
  initialCategoriesLimit = DEFAULT_INITIAL_CATEGORIES,
  initialTagsLimit = DEFAULT_INITIAL_TAGS,
  loadMoreStep = DEFAULT_LOAD_MORE_STEP,
}: Readonly<ContentFiltersProps>): ReactNode {
  const [categoriesLimit, setCategoriesLimit] = useState(initialCategoriesLimit);
  const [tagsLimit, setTagsLimit] = useState(initialTagsLimit);

  const hasFilters = Boolean(activeCategorySlug || activeTagSlug);

  if (categories.length === 0 && tags.length === 0) {
    return null;
  }

  const { visibleItems: visibleCategories, remainingCount: remainingCategories } =
    selectVisibleItems(categories, categoriesLimit, activeCategorySlug);
  const { visibleItems: visibleTags, remainingCount: remainingTags } = selectVisibleItems(
    tags,
    tagsLimit,
    activeTagSlug,
  );

  const isCategoriesExpanded = categoriesLimit > initialCategoriesLimit;
  const isTagsExpanded = tagsLimit > initialTagsLimit;

  return (
    <GlassPanel padding="md" className="space-y-4">
      {categories.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {labels.categoriesLabel}
            </p>
            {hasFilters ? (
              <Link
                href={`/${locale}/ghid`}
                scroll={false}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-white/10 hover:text-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                {labels.clearFilters}
              </Link>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={buildGuidesFilterHref(locale, undefined, activeTagSlug)}
              scroll={false}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                !activeCategorySlug
                  ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                  : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
              )}
            >
              {labels.allCategories}
            </Link>

            {visibleCategories.map((category) => {
              const isActive = activeCategorySlug === category.slug;
              return (
                <Link
                  key={category.id}
                  href={buildGuidesFilterHref(locale, category.slug, activeTagSlug)}
                  scroll={false}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                      : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
                  )}
                >
                  {getLocalizedCategoryName(category, locale)}
                </Link>
              );
            })}

            {remainingCategories > 0 ? (
              <button
                type="button"
                onClick={() => setCategoriesLimit((current) => current + loadMoreStep)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-sky-400/35 bg-sky-400/[0.06] px-3 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-sky-400/15 hover:text-sky-200"
                data-testid="categories-load-more"
              >
                <span>
                  {labels.showMore} (+{remainingCategories})
                </span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}

            {isCategoriesExpanded ? (
              <button
                type="button"
                onClick={() => setCategoriesLimit(initialCategoriesLimit)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-white/10 hover:text-primary"
                data-testid="categories-show-less"
              >
                <span>{labels.showLess}</span>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tags.length > 0 ? (
        <div className="space-y-2 border-t border-white/10 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {labels.tagsLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildGuidesFilterHref(locale, activeCategorySlug, undefined)}
              scroll={false}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                !activeTagSlug
                  ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-white/[0.03] text-muted hover:bg-white/10 hover:text-primary',
              )}
            >
              {labels.allTags}
            </Link>

            {visibleTags.map((tag) => {
              const isActive = activeTagSlug === tag.slug;
              return (
                <Link
                  key={tag.id}
                  href={buildGuidesFilterHref(locale, activeCategorySlug, tag.slug)}
                  scroll={false}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    isActive
                      ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                      : 'border-white/10 bg-white/[0.03] text-muted hover:bg-white/10 hover:text-primary',
                  )}
                >
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  {tag.name}
                </Link>
              );
            })}

            {remainingTags > 0 ? (
              <button
                type="button"
                onClick={() => setTagsLimit((current) => current + loadMoreStep)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-sky-400/35 bg-sky-400/[0.06] px-2.5 py-1 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-sky-400/15 hover:text-sky-200"
                data-testid="tags-load-more"
              >
                <span>
                  {labels.showMore} (+{remainingTags})
                </span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}

            {isTagsExpanded ? (
              <button
                type="button"
                onClick={() => setTagsLimit(initialTagsLimit)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-white/10 hover:text-primary"
                data-testid="tags-show-less"
              >
                <span>{labels.showLess}</span>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </GlassPanel>
  );
}
