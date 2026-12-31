'use client';

import { SEARCH_ENTITY_TYPES, type SearchEntityType } from '@borsa/shared';
import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui';
import type { ContentLocale } from '@/lib/i18n/config';
import type { SearchDictionary } from '@/lib/i18n/search-dictionary';
import { buildSearchPageHref } from '@/lib/search/query-params';
import { cn } from '@/lib/utils/cn';

export interface SearchBarClientLabels {
  readonly form: SearchDictionary['form'];
  readonly entityTypes: SearchDictionary['entityTypes'];
}

export interface SearchBarClientProps {
  readonly locale: ContentLocale;
  readonly initialQuery: string;
  readonly activeTypes: readonly SearchEntityType[];
  readonly labels: SearchBarClientLabels;
}

export function SearchBarClient({
  locale,
  initialQuery,
  activeTypes,
  labels,
}: Readonly<SearchBarClientProps>): ReactNode {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const navigateWith = (nextQuery: string, nextTypes: readonly SearchEntityType[]): void => {
    const href = buildSearchPageHref(locale, {
      q: nextQuery,
      types: nextTypes,
      page: 1,
    });
    router.push(href);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    navigateWith(query, activeTypes);
  };

  const handleToggleType = (entityType: SearchEntityType | 'all'): void => {
    if (entityType === 'all') {
      navigateWith(query, []);
      return;
    }

    const exists = activeTypes.includes(entityType);
    const nextTypes = exists
      ? activeTypes.filter((item) => item !== entityType)
      : [...activeTypes, entityType];

    navigateWith(query, nextTypes);
  };

  const isAllActive = activeTypes.length === 0;

  return (
    <div className="space-y-4">
      <form
        role="search"
        onSubmit={handleSubmit}
        className="alpine-glass flex items-center gap-2 rounded-2xl p-2"
      >
        <Search className="ml-2 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          aria-label={labels.form.inputAriaLabel}
          placeholder={labels.form.inputPlaceholder}
          maxLength={120}
          className="h-10 min-w-0 flex-1 bg-transparent px-1 text-sm text-primary placeholder:text-muted focus:outline-none sm:text-base"
        />
        {query.length > 0 ? (
          <button
            type="button"
            aria-label={labels.form.clearLabel}
            onClick={() => {
              setQuery('');
              navigateWith('', activeTypes);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-white/10 hover:text-primary cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        <Button type="submit" variant="primary" size="sm" className="shrink-0 rounded-xl">
          {labels.form.submitLabel}
        </Button>
      </form>

      <div
        role="group"
        aria-label={labels.form.facetAriaLabel}
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          aria-pressed={isAllActive}
          onClick={() => {
            handleToggleType('all');
          }}
          className={cn(
            'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
            isAllActive
              ? 'border-sky-400/50 bg-sky-400/15 text-primary'
              : 'border-[var(--glass-border)] bg-[var(--glass-bg)] text-secondary hover:bg-white/10 hover:text-primary',
          )}
        >
          {labels.form.allFacet}
        </button>

        {SEARCH_ENTITY_TYPES.map((entityType) => {
          const isSelected = activeTypes.includes(entityType);
          return (
            <button
              key={entityType}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                handleToggleType(entityType);
              }}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
                isSelected
                  ? 'border-sky-400/50 bg-sky-400/15 text-primary'
                  : 'border-[var(--glass-border)] bg-[var(--glass-bg)] text-secondary hover:bg-white/10 hover:text-primary',
              )}
            >
              {labels.entityTypes[entityType]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
