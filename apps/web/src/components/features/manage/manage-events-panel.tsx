'use client';

import {
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  type ContentLocale,
  type EventCategory,
  type EventResponse,
  type EventStatus,
  type PaginationMeta,
} from '@borsa/shared';
import {
  CalendarDays,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Input,
  ProblemBanner,
  StatusBanner,
  buttonClassName,
} from '@/components/ui';
import { ApiProblemError, deleteManageEvent, listManageEvents } from '@/lib/api';
import type { ManageEventsListLabels } from '@/lib/i18n';
import { formatBucharestDateTime } from '@/lib/manage/datetime';
import { normalizeUnknownError } from '../auth/form-errors';
import { ConfirmDeleteModal } from './confirm-delete-modal';

export interface ManageEventsPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ManageEventsListLabels;
}

function eventStatusVariant(status: EventStatus): 'open' | 'warn' | 'closed' | 'neutral' {
  switch (status) {
    case 'published':
      return 'open';
    case 'draft':
      return 'warn';
    case 'cancelled':
      return 'closed';
    case 'archived':
      return 'neutral';
  }
}

export function ManageEventsPanel({ locale, labels }: Readonly<ManageEventsPanelProps>): ReactNode {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statusParam = (searchParams.get('status') ?? '') as EventStatus | '';
  const categoryParam = (searchParams.get('category') ?? '') as EventCategory | '';
  const timeframeParam = (searchParams.get('timeframe') ?? '') as 'upcoming' | 'past' | '';
  const searchParam = searchParams.get('search') ?? '';
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(searchParam);
  const [items, setItems] = useState<readonly EventResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EventResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>): void => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const loadData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    const nowIso = new Date().toISOString();
    try {
      const data = await listManageEvents({
        page: pageParam,
        limit: 20,
        locale,
        status: statusParam || undefined,
        category: categoryParam || undefined,
        from: timeframeParam === 'upcoming' ? nowIso : undefined,
        to: timeframeParam === 'past' ? nowIso : undefined,
        search: searchParam.trim() || undefined,
      });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [
    categoryParam,
    labels.genericError,
    locale,
    pageParam,
    searchParam,
    statusParam,
    timeframeParam,
  ]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSearchSubmit = (event: FormEvent): void => {
    event.preventDefault();
    updateUrlParams({ search: searchInput.trim() || undefined, page: '1' });
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!deleteTarget) {
      return;
    }
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      await deleteManageEvent(deleteTarget.id);
      setDeleteTarget(null);
      setNotice(labels.deletedNotice);
      await loadData();
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-primary">{labels.title}</h1>
            <p className="text-sm text-secondary">{labels.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{labels.refreshCta}</span>
            </Button>
            <Link
              href={`/${locale}/dashboard/manage/events/new`}
              className={buttonClassName('primary', 'sm')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{labels.createCta}</span>
            </Link>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={labels.searchPlaceholder}
              className="pl-9"
            />
          </div>

          <select
            aria-label={labels.filterStatusLabel}
            value={statusParam}
            onChange={(e) => updateUrlParams({ status: e.target.value || undefined, page: '1' })}
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterStatusLabel}: {labels.allFilter}
            </option>
            {EVENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {labels.statuses[status]}
              </option>
            ))}
          </select>

          <select
            aria-label={labels.filterCategoryLabel}
            value={categoryParam}
            onChange={(e) => updateUrlParams({ category: e.target.value || undefined, page: '1' })}
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterCategoryLabel}: {labels.allFilter}
            </option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {labels.categories[category]}
              </option>
            ))}
          </select>

          <select
            aria-label={labels.filterTimeframeLabel}
            value={timeframeParam}
            onChange={(e) => updateUrlParams({ timeframe: e.target.value || undefined, page: '1' })}
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterTimeframeLabel}: {labels.timeframeAll}
            </option>
            <option value="upcoming">{labels.timeframeUpcoming}</option>
            <option value="past">{labels.timeframePast}</option>
          </select>
        </form>

        {error ? <ProblemBanner error={error} requestIdLabel={labels.requestIdLabel} /> : null}
        {notice ? <StatusBanner variant="success" message={notice} /> : null}
      </div>

      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 shadow-2xl shadow-black/40 backdrop-blur-xl overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-secondary">{labels.loading}</p>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-secondary">{labels.empty}</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3">{labels.colTitle}</th>
                    <th className="px-4 py-3">{labels.colSchedule}</th>
                    <th className="px-4 py-3">{labels.colCategory}</th>
                    <th className="px-4 py-3">{labels.colStatus}</th>
                    <th className="px-4 py-3 text-right">{labels.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {items.map((ev) => (
                    <tr
                      key={ev.id}
                      className="transition-colors hover:bg-[var(--bg-surface-hover)]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-primary">{ev.translation.title}</span>
                          {ev.isFeatured ? (
                            <Badge variant="warn">
                              <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                              {labels.featuredBadge}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="text-xs text-muted tabular-nums">
                          #{ev.id} · /{ev.slug}
                          {ev.venueName ? ` · ${ev.venueName}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-secondary tabular-nums">
                        <div className="inline-flex items-center gap-1">
                          <CalendarDays
                            className="h-3.5 w-3.5 text-[var(--accent-alpine)]"
                            aria-hidden="true"
                          />
                          <span>{formatBucharestDateTime(ev.startsAt, locale)}</span>
                        </div>
                        <div className="text-muted">
                          → {formatBucharestDateTime(ev.endsAt, locale)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-secondary">{labels.categories[ev.category]}</td>
                      <td className="px-4 py-3">
                        <Badge variant={eventStatusVariant(ev.status)}>
                          {labels.statuses[ev.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {ev.status === 'published' ? (
                            <Link
                              href={`/${locale}/evenimente/${ev.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonClassName('ghost', 'sm')}
                              title={labels.viewPublicCta}
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          ) : null}
                          <Link
                            href={`/${locale}/dashboard/manage/events/${ev.id}`}
                            className={buttonClassName('outline', 'sm')}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{labels.editCta}</span>
                          </Link>
                          <Button
                            type="button"
                            variant="outline"
                            className="border-red-500/40 text-red-300 hover:bg-red-500/15"
                            size="sm"
                            onClick={() => setDeleteTarget(ev)}
                            aria-label={`${labels.deleteCta} ${ev.translation.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-white/10 md:hidden">
              {items.map((ev) => (
                <div key={ev.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-primary">{ev.translation.title}</p>
                      <p className="text-xs text-muted tabular-nums">
                        #{ev.id} · {labels.categories[ev.category]}
                      </p>
                    </div>
                    <Badge variant={eventStatusVariant(ev.status)}>
                      {labels.statuses[ev.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-secondary tabular-nums">
                    {formatBucharestDateTime(ev.startsAt, locale)} →{' '}
                    {formatBucharestDateTime(ev.endsAt, locale)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/${locale}/dashboard/manage/events/${ev.id}`}
                      className={buttonClassName('outline', 'sm')}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{labels.editCta}</span>
                    </Link>
                    {ev.status === 'published' ? (
                      <Link
                        href={`/${locale}/evenimente/${ev.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClassName('ghost', 'sm')}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{labels.viewPublicCta}</span>
                      </Link>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      className="border-red-500/40 text-red-300 hover:bg-red-500/15"
                      size="sm"
                      onClick={() => setDeleteTarget(ev)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{labels.deleteCta}</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {meta && meta.totalPages > 1 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-xs text-secondary">
            <span className="tabular-nums">
              {labels.pagination.pageOf} {meta.page} / {meta.totalPages} · {meta.totalItems}{' '}
              {labels.pagination.totalItems}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!meta.hasPreviousPage}
                onClick={() => updateUrlParams({ page: String(Math.max(1, meta.page - 1)) })}
              >
                {labels.pagination.previous}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => updateUrlParams({ page: String(meta.page + 1) })}
              >
                {labels.pagination.next}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDeleteModal
        open={deleteTarget !== null}
        itemLabel={deleteTarget?.translation.title}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
