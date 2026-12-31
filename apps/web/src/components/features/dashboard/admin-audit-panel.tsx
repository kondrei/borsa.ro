'use client';

import type { AuditLogResponse } from '@borsa/shared';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Badge, Button, Input, ProblemBanner } from '@/components/ui';
import { ApiProblemError, fetchAdminAuditLogs } from '@/lib/api';
import type { AdminDashboardLabels, ContentLocale } from '@/lib/i18n';
import { normalizeUnknownError } from '../auth/form-errors';

export interface AdminAuditPanelProps {
  readonly locale: ContentLocale;
  readonly labels: AdminDashboardLabels['audit'];
  readonly genericError: string;
  readonly requestIdLabel: string;
}

function formatBucharestDate(iso: string, locale: ContentLocale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const tag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.DateTimeFormat(tag, {
    timeZone: 'Europe/Bucharest',
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
}

export function AdminAuditPanel({
  locale,
  labels,
  genericError,
  requestIdLabel,
}: Readonly<AdminAuditPanelProps>): ReactNode {
  const [actionFilter, setActionFilter] = useState('');
  const [targetTypeFilter, setTargetTypeFilter] = useState('');
  const [appliedAction, setAppliedAction] = useState('');
  const [appliedTargetType, setAppliedTargetType] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<readonly AuditLogResponse[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);

  const loadLogs = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchAdminAuditLogs({
        page,
        limit: 25,
        ...(appliedAction ? { action: appliedAction } : {}),
        ...(appliedTargetType ? { targetType: appliedTargetType } : {}),
      });
      setItems(result.items);
      setTotalPages(Math.max(1, result.meta.totalPages));
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsLoading(false);
    }
  }, [appliedAction, appliedTargetType, genericError, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setPage(1);
    setAppliedAction(actionFilter.trim());
    setAppliedTargetType(targetTypeFilter.trim());
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
            {labels.title}
          </h1>
          <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
        </div>

        <form
          onSubmit={handleFilterSubmit}
          className="flex flex-col gap-2.5 border-t border-white/10 pt-4 sm:flex-row"
        >
          <Input
            value={actionFilter}
            placeholder={labels.actionPlaceholder}
            onChange={(event) => {
              setActionFilter(event.target.value);
            }}
          />
          <Input
            value={targetTypeFilter}
            placeholder={labels.targetTypePlaceholder}
            onChange={(event) => {
              setTargetTypeFilter(event.target.value);
            }}
          />
          <Button type="submit" variant="outline" size="sm" className="shrink-0">
            {labels.filterCta}
          </Button>
        </form>
      </div>

      <ProblemBanner error={error} fallbackMessage={genericError} requestIdLabel={requestIdLabel} />

      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-4 sm:p-6 space-y-4">
        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted">{labels.loading}</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{labels.empty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-muted">
                  <th className="py-2.5 pr-4 font-semibold">{labels.occurredAtLabel}</th>
                  <th className="py-2.5 pr-4 font-semibold">{labels.actionLabel}</th>
                  <th className="py-2.5 pr-4 font-semibold">{labels.actorLabel}</th>
                  <th className="py-2.5 pr-4 font-semibold">{labels.targetLabel}</th>
                  <th className="py-2.5 font-semibold">{labels.correlationLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {items.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 whitespace-nowrap text-secondary tabular-nums">
                      {formatBucharestDate(entry.occurredAt, locale)}
                    </td>
                    <td className="py-3 pr-4 font-mono text-primary">{entry.action}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {entry.actorId !== null ? (
                        <span className="inline-flex items-center gap-1.5 tabular-nums text-secondary">
                          #{entry.actorId}
                          {entry.actorRole ? (
                            <Badge variant="neutral">{entry.actorRole}</Badge>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-muted">system</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap font-mono text-secondary tabular-nums">
                      {entry.targetType}
                      {entry.targetId !== null ? ` #${entry.targetId}` : ''}
                    </td>
                    <td className="py-3 font-mono text-[11px] text-muted">
                      {entry.correlationId ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-secondary">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => {
                setPage((prev) => Math.max(1, prev - 1));
              }}
            >
              {labels.previousPageCta}
            </Button>
            <span className="tabular-nums">
              {labels.pageLabel} {page} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((prev) => Math.min(totalPages, prev + 1));
              }}
            >
              {labels.nextPageCta}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
