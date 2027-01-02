'use client';

import {
  BUSINESS_STATUSES,
  BUSINESS_TYPES,
  type BusinessListingResponse,
  type BusinessStatus,
  type BusinessType,
  type ContentLocale,
  type PaginationMeta,
} from '@borsa/shared';
import {
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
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
import { ApiProblemError, deleteManageBusiness, listManageBusinesses } from '@/lib/api';
import type { ManageBusinessesListLabels } from '@/lib/i18n';
import { normalizeUnknownError } from '../auth/form-errors';
import { ConfirmDeleteModal } from './confirm-delete-modal';

export interface ManageBusinessesPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ManageBusinessesListLabels;
}

function businessStatusBadgeVariant(
  status: BusinessStatus,
): 'open' | 'warn' | 'closed' | 'neutral' {
  switch (status) {
    case 'published':
      return 'open';
    case 'draft':
      return 'warn';
    case 'suspended':
      return 'closed';
    case 'archived':
      return 'neutral';
  }
}

export function ManageBusinessesPanel({
  locale,
  labels,
}: Readonly<ManageBusinessesPanelProps>): ReactNode {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statusParam = (searchParams.get('status') ?? '') as BusinessStatus | '';
  const typeParam = (searchParams.get('businessType') ?? '') as BusinessType | '';
  const featuredParam = (searchParams.get('isFeatured') ?? '') as 'true' | 'false' | '';
  const verifiedParam = (searchParams.get('isVerified') ?? '') as 'true' | 'false' | '';
  const searchParam = searchParams.get('search') ?? '';
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(searchParam);
  const [items, setItems] = useState<readonly BusinessListingResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<BusinessListingResponse | null>(null);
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
      const data = await listManageBusinesses({
        page: pageParam,
        limit: 20,
        locale,
        status: statusParam || undefined,
        businessType: typeParam || undefined,
        isFeatured: featuredParam || undefined,
        isVerified: verifiedParam || undefined,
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
    featuredParam,
    labels.genericError,
    locale,
    pageParam,
    searchParam,
    statusParam,
    typeParam,
    verifiedParam,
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
      await deleteManageBusiness(deleteTarget.id);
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
              href={`/${locale}/dashboard/manage/businesses/new`}
              className={buttonClassName('primary', 'sm')}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{labels.createCta}</span>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-6">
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
            {BUSINESS_STATUSES.map((status) => (
              <option key={status} value={status}>
                {labels.statuses[status]}
              </option>
            ))}
          </select>

          <select
            aria-label={labels.filterTypeLabel}
            value={typeParam}
            onChange={(e) =>
              updateUrlParams({ businessType: e.target.value || undefined, page: '1' })
            }
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterTypeLabel}: {labels.allFilter}
            </option>
            {BUSINESS_TYPES.map((type) => (
              <option key={type} value={type}>
                {labels.types[type]}
              </option>
            ))}
          </select>

          <select
            aria-label={labels.filterFeaturedLabel}
            value={featuredParam}
            onChange={(e) =>
              updateUrlParams({ isFeatured: e.target.value || undefined, page: '1' })
            }
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterFeaturedLabel}: {labels.allFilter}
            </option>
            <option value="true">{labels.yesLabel}</option>
            <option value="false">{labels.noLabel}</option>
          </select>

          <select
            aria-label={labels.filterVerifiedLabel}
            value={verifiedParam}
            onChange={(e) =>
              updateUrlParams({ isVerified: e.target.value || undefined, page: '1' })
            }
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <option value="">
              {labels.filterVerifiedLabel}: {labels.allFilter}
            </option>
            <option value="true">{labels.yesLabel}</option>
            <option value="false">{labels.noLabel}</option>
          </select>
        </form>

        {error ? <ProblemBanner error={error} requestIdLabel={labels.requestIdLabel} /> : null}
        {notice ? <StatusBanner variant="success" message={notice} /> : null}
      </div>

      {/* Results */}
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 shadow-2xl shadow-black/40 backdrop-blur-xl overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-secondary">{labels.loading}</p>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-secondary">{labels.empty}</p>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3">{labels.colName}</th>
                    <th className="px-4 py-3">{labels.colType}</th>
                    <th className="px-4 py-3">{labels.colStatus}</th>
                    <th className="px-4 py-3">{labels.colFlags}</th>
                    <th className="px-4 py-3 text-right">{labels.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[var(--bg-surface-hover)]"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-primary">{item.translation.name}</div>
                        <div className="text-xs text-muted tabular-nums">
                          #{item.id} · /{item.slug}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        {labels.types[item.businessType]}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={businessStatusBadgeVariant(item.status)}>
                          {labels.statuses[item.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {item.isFeatured ? (
                            <Badge variant="warn">
                              <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                              {labels.featuredBadge}
                            </Badge>
                          ) : null}
                          {item.isVerified ? (
                            <Badge variant="alpine">
                              <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                              {labels.verifiedBadge}
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status === 'published' ? (
                            <Link
                              href={`/${locale}/firme/${item.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonClassName('ghost', 'sm')}
                              title={labels.viewPublicCta}
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          ) : null}
                          <Link
                            href={`/${locale}/dashboard/manage/businesses/${item.id}`}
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
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`${labels.deleteCta} ${item.translation.name}`}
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

            {/* Mobile stacked cards */}
            <div className="divide-y divide-white/10 md:hidden">
              {items.map((item) => (
                <div key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-primary">{item.translation.name}</p>
                      <p className="text-xs text-muted tabular-nums">
                        #{item.id} · {labels.types[item.businessType]}
                      </p>
                    </div>
                    <Badge variant={businessStatusBadgeVariant(item.status)}>
                      {labels.statuses[item.status]}
                    </Badge>
                  </div>

                  {(item.isFeatured || item.isVerified) && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.isFeatured ? (
                        <Badge variant="warn">{labels.featuredBadge}</Badge>
                      ) : null}
                      {item.isVerified ? (
                        <Badge variant="alpine">{labels.verifiedBadge}</Badge>
                      ) : null}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/${locale}/dashboard/manage/businesses/${item.id}`}
                      className={buttonClassName('outline', 'sm')}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{labels.editCta}</span>
                    </Link>
                    {item.status === 'published' ? (
                      <Link
                        href={`/${locale}/firme/${item.slug}`}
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
                      onClick={() => setDeleteTarget(item)}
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

        {/* Pagination */}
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
        itemLabel={deleteTarget?.translation.name}
        labels={labels.confirmDelete}
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
