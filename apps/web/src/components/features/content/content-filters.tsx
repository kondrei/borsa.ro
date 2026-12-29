import type { CategoryResponse, TagResponse } from '@borsa/shared';
import { Tag, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { GlassPanel } from '@/components/ui/glass-panel';
import type { ContentLocale, ShellDictionary } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { getLocalizedCategoryName } from './article-card';

export interface ContentFiltersProps {
  locale: ContentLocale;
  dictionary: ShellDictionary;
  categories: readonly CategoryResponse[];
  tags: readonly TagResponse[];
  activeCategorySlug?: string | undefined;
  activeTagSlug?: string | undefined;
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

export function ContentFilters({
  locale,
  dictionary,
  categories,
  tags,
  activeCategorySlug,
  activeTagSlug,
}: Readonly<ContentFiltersProps>): ReactNode {
  const hasFilters = Boolean(activeCategorySlug || activeTagSlug);

  if (categories.length === 0 && tags.length === 0) {
    return null;
  }

  return (
    <GlassPanel padding="md" className="space-y-4">
      {categories.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {dictionary.content.categoriesLabel}
            </p>
            {hasFilters ? (
              <Link
                href={`/${locale}/ghid`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-white/10 hover:text-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                {dictionary.content.clearFilters}
              </Link>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={buildGuidesFilterHref(locale, undefined, activeTagSlug)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                !activeCategorySlug
                  ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                  : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
              )}
            >
              {dictionary.content.allCategories}
            </Link>

            {categories.map((category) => {
              const isActive = activeCategorySlug === category.slug;
              return (
                <Link
                  key={category.id}
                  href={buildGuidesFilterHref(locale, category.slug, activeTagSlug)}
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
          </div>
        </div>
      ) : null}

      {tags.length > 0 ? (
        <div className="space-y-2 border-t border-white/10 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {dictionary.content.tagsLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildGuidesFilterHref(locale, activeCategorySlug, undefined)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                !activeTagSlug
                  ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-white/[0.03] text-muted hover:bg-white/10 hover:text-primary',
              )}
            >
              {dictionary.content.allTags}
            </Link>

            {tags.map((tag) => {
              const isActive = activeTagSlug === tag.slug;
              return (
                <Link
                  key={tag.id}
                  href={buildGuidesFilterHref(locale, activeCategorySlug, tag.slug)}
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
          </div>
        </div>
      ) : null}
    </GlassPanel>
  );
}
