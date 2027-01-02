'use client';

import {
  PLACE_CATEGORIES,
  type ContentLocale,
  type PaginationMeta,
  type PlaceCategory,
  type PlaceResponse,
} from '@borsa/shared';
import { MapPin, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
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
import { ApiProblemError, deleteManagePlace, listManagePlaces } from '@/lib/api';
import type { ManagePlacesListLabels } from '@/lib/i18n';
import { normalizeUnknownError } from '../auth/form-errors';
import { ConfirmDeleteModal } from './confirm-delete-modal';

export interface ManagePlacesPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ManagePlacesListLabels;
}

export function ManagePlacesPanel({ locale, labels }: Readonly<ManagePlacesPanelProps>): ReactNode {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const categoryParam = (searchParams.get('category') ?? '') as PlaceCategory | '';
  const publishedParam = (searchParams.get('isPublished') ?? '') as 'true' | 'false' | '';
  const searchParam = searchParams.get('search') ?? '';
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(searchParam);
  const [items, setItems] = useState<readonly PlaceResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PlaceResponse | null>(null);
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
    try {
      const data = await listManagePlaces({
        page: pageParam,
        limit: 20,
        locale,
        category: categoryParam || undefined,
        isPublished: publishedParam || undefined,
        search: searchParam.trim() || undefined,
      });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, labels.genericError));
    } finally {
      setIsLoading(false);
    }
  }, [categoryParam, labels.genericError, locale, pageParam, publishedParam, searchParam]);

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
      await deleteManagePlace(deleteTarget.id);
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
              href={`/${locale}/dashboard/manage/places/new`}
              className={buttonClassName('primary', 'sm')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{labels.createCta}</span>
            </Link>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-4">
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
            aria-label={labels.filterCategoryLabel}
            value={categoryParam}
            onChange={(e) => updateUrlParams({ category: e.target.value || undefined, page: '1' })}
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterCategoryLabel}: {labels.allFilter}
            </option>
            {PLACE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {labels.categories[category]}
              </option>
            ))}
          </select>

          <select
            aria-label={labels.filterPublishedLabel}
            value={publishedParam}
            onChange={(e) =>
              updateUrlParams({ isPublished: e.target.value || undefined, page: '1' })
            }
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterPublishedLabel}: {labels.allFilter}
            </option>
            <option value="true">{labels.publishedLabel}</option>
            <option value="false">{labels.unpublishedLabel}</option>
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
                    <th className="px-4 py-3">{labels.colName}</th>
                    <th className="px-4 py-3">{labels.colCategory}</th>
                    <th className="px-4 py-3">{labels.colCoordinates}</th>
                    <th className="px-4 py-3">{labels.colStatus}</th>
                    <th className="px-4 py-3 text-right">{labels.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {items.map((place) => (
                    <tr
                      key={place.id}
                      className="transition-colors hover:bg-[var(--bg-surface-hover)]"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-primary">{place.name}</div>
                        <div className="text-xs text-muted tabular-nums">
                          #{place.id} · /{place.slug}
                          {place.address ? ` · ${place.address}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        {labels.categories[place.category]}
                      </td>
                      <td className="px-4 py-3 text-xs text-secondary tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MapPin
                            className="h-3.5 w-3.5 text-[var(--accent-alpine)]"
                            aria-hidden="true"
                          />
                          {place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={place.isPublished ? 'open' : 'warn'}>
                          {place.isPublished ? labels.publishedLabel : labels.unpublishedLabel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/${locale}/dashboard/manage/places/${place.id}`}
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
                            onClick={() => setDeleteTarget(place)}
                            aria-label={`${labels.deleteCta} ${place.name}`}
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
              {items.map((place) => (
                <div key={place.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-primary">{place.name}</p>
                      <p className="text-xs text-muted tabular-nums">
                        #{place.id} · {labels.categories[place.category]}
                      </p>
                    </div>
                    <Badge variant={place.isPublished ? 'open' : 'warn'}>
                      {place.isPublished ? labels.publishedLabel : labels.unpublishedLabel}
                    </Badge>
                  </div>
                  <p className="text-xs text-secondary tabular-nums">
                    {place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/${locale}/dashboard/manage/places/${place.id}`}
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
                      onClick={() => setDeleteTarget(place)}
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
        itemLabel={deleteTarget?.name}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
