'use client';

import { EVENT_CATEGORIES, type EventCategory } from '@borsa/shared';
import { CalendarDays, Sparkles, Star, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { GlassPanel } from '@/components/ui/glass-panel';
import { buildEventsHref, type EventsFilterState } from '@/lib/events/query-params';
import type { ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface EventsFiltersLabels {
  readonly tabWeekend: string;
  readonly tabUpcoming: string;
  readonly weekendTimezoneNote: string;
  readonly categoriesLabel: string;
  readonly allCategories: string;
  readonly featuredOnly: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly applyDatesCta: string;
  readonly clearFilters: string;
  readonly categories: Record<EventCategory, string>;
}

export interface EventsFiltersProps {
  locale: ContentLocale;
  state: EventsFilterState;
  labels: EventsFiltersLabels;
}

export function EventsFilters({ locale, state, labels }: Readonly<EventsFiltersProps>): ReactNode {
  const router = useRouter();
  const [fromDate, setFromDate] = useState<string>(state.fromDate ?? '');
  const [toDate, setToDate] = useState<string>(state.toDate ?? '');

  const hasFilters = Boolean(state.category || state.isFeatured || state.fromDate || state.toDate);

  function handleDateSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const href = buildEventsHref(locale, {
      ...state,
      tab: 'upcoming',
      page: 1,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    });
    router.push(href, { scroll: false });
  }

  return (
    <GlassPanel padding="md" className="space-y-4">
      {/* Mode switcher: This Weekend vs All Upcoming */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="alpine-glass inline-flex rounded-xl p-1">
          <Link
            href={buildEventsHref(locale, {
              tab: 'weekend',
              page: 1,
              category: state.category,
            })}
            scroll={false}
            data-testid="events-tab-weekend"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors',
              state.tab === 'weekend'
                ? 'bg-[var(--accent-alpine)] text-slate-950'
                : 'text-secondary hover:text-primary',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.tabWeekend}</span>
          </Link>

          <Link
            href={buildEventsHref(locale, {
              ...state,
              tab: 'upcoming',
              page: 1,
            })}
            scroll={false}
            data-testid="events-tab-upcoming"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors',
              state.tab === 'upcoming'
                ? 'bg-[var(--accent-alpine)] text-slate-950'
                : 'text-secondary hover:text-primary',
            )}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.tabUpcoming}</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {state.tab === 'weekend' ? (
            <span className="text-xs text-muted">{labels.weekendTimezoneNote}</span>
          ) : null}

          {hasFilters ? (
            <Link
              href={buildEventsHref(locale, { tab: state.tab, page: 1 })}
              scroll={false}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-white/10 hover:text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{labels.clearFilters}</span>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Category pills */}
      <div className="space-y-2 border-t border-white/10 pt-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          {labels.categoriesLabel}
        </p>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <Link
            href={buildEventsHref(locale, { ...state, page: 1, category: undefined })}
            scroll={false}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
              !state.category
                ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
            )}
          >
            {labels.allCategories}
          </Link>

          {EVENT_CATEGORIES.map((category) => {
            const isActive = state.category === category;
            return (
              <Link
                key={category}
                href={buildEventsHref(locale, { ...state, page: 1, category })}
                scroll={false}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive
                    ? 'border-sky-400/50 bg-sky-400/20 text-sky-200'
                    : 'border-white/12 bg-white/5 text-secondary hover:bg-white/10 hover:text-primary',
                )}
              >
                {labels.categories[category]}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Upcoming date-range + featured filters */}
      {state.tab === 'upcoming' ? (
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-3">
          <Link
            href={buildEventsHref(locale, {
              ...state,
              page: 1,
              isFeatured: state.isFeatured ? undefined : true,
            })}
            scroll={false}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
              state.isFeatured
                ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
                : 'border-white/12 bg-white/[0.04] text-secondary hover:bg-white/10 hover:text-primary',
            )}
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.featuredOnly}</span>
          </Link>

          <form onSubmit={handleDateSubmit} className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-muted">
              <span>{labels.fromLabel}</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border border-white/15 bg-[var(--bg-canvas)]/75 px-2.5 py-1.5 text-xs text-primary tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              />
            </label>

            <label className="flex flex-col gap-1 text-[11px] font-medium text-muted">
              <span>{labels.toLabel}</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border border-white/15 bg-[var(--bg-canvas)]/75 px-2.5 py-1.5 text-xs text-primary tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              />
            </label>

            <Button type="submit" variant="glass" size="sm">
              {labels.applyDatesCta}
            </Button>
          </form>
        </div>
      ) : null}
    </GlassPanel>
  );
}
