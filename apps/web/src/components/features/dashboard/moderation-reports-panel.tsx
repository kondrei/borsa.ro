'use client';

import {
  ABUSE_REPORT_REASONS,
  ABUSE_REPORT_STATUS,
  ABUSE_REPORT_STATUSES,
  ReviewAbuseReportRequestSchema,
  type AbuseReportReason,
  type AbuseReportResponse,
  type AbuseReportStatus,
} from '@borsa/shared';
import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, ProblemBanner, StatusBanner } from '@/components/ui';
import { ApiProblemError, fetchAbuseReports, reviewAbuseReport } from '@/lib/api';
import type { ContentLocale, ModerationDashboardLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { normalizeUnknownError } from '../auth/form-errors';

export interface ModerationReportsPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ModerationDashboardLabels['reports'];
  readonly genericError: string;
  readonly requestIdLabel: string;
}

function formatDate(iso: string | null, locale: ContentLocale): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const tag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.DateTimeFormat(tag, {
    timeZone: 'Europe/Bucharest',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function ModerationReportsPanel({
  locale,
  labels,
  genericError,
  requestIdLabel,
}: Readonly<ModerationReportsPanelProps>): ReactNode {
  const [statusFilter, setStatusFilter] = useState<'' | AbuseReportStatus>(
    ABUSE_REPORT_STATUS.OPEN,
  );
  const [reasonFilter, setReasonFilter] = useState<'' | AbuseReportReason>('');
  const [items, setItems] = useState<readonly AbuseReportResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [flagById, setFlagById] = useState<Record<number, boolean>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadReports = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchAbuseReports({
        page: 1,
        limit: 30,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(reasonFilter ? { reason: reasonFilter } : {}),
      });
      setItems(result.items);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsLoading(false);
    }
  }, [genericError, reasonFilter, statusFilter]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleReview = async (
    reportId: number,
    nextStatus: 'under_review' | 'resolved_action_taken' | 'dismissed',
  ): Promise<void> => {
    setError(null);
    setNotice(null);

    const rawNote = (notesById[reportId] ?? '').trim();
    const flagTargetPost = Boolean(flagById[reportId]);

    const parsed = ReviewAbuseReportRequestSchema.safeParse({
      status: nextStatus,
      ...(rawNote.length > 0 ? { resolutionNote: rawNote } : {}),
      flagTargetPost,
    });

    if (!parsed.success) {
      setError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: parsed.error.issues[0]?.message ?? genericError,
          instance: `/api/moderation/reports/${reportId}`,
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    setBusyId(reportId);
    try {
      await reviewAbuseReport(reportId, parsed.data);
      setNotice(labels.updatedNotice);
      await loadReports();
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
              {labels.title}
            </h1>
            <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => {
              void loadReports();
            }}
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5', isLoading ? 'animate-spin' : undefined)}
              aria-hidden="true"
            />
            {labels.refreshCta}
          </Button>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-white/10 pt-4">
          <label className="flex items-center gap-2 text-xs text-secondary">
            <span>{labels.filterStatusLabel}</span>
            <select
              aria-label={labels.filterStatusLabel}
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as '' | AbuseReportStatus);
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">{labels.allFilter}</option>
              {ABUSE_REPORT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {labels.statuses[status]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-secondary">
            <span>{labels.filterReasonLabel}</span>
            <select
              aria-label={labels.filterReasonLabel}
              value={reasonFilter}
              onChange={(event) => {
                setReasonFilter(event.target.value as '' | AbuseReportReason);
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">{labels.allFilter}</option>
              {ABUSE_REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {labels.reasons[reason]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      <ProblemBanner error={error} fallbackMessage={genericError} requestIdLabel={requestIdLabel} />

      {isLoading ? (
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-8 text-center text-sm text-muted">
          {labels.loading}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-8 text-center text-sm text-muted">
          {labels.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((report) => {
            const isActionable =
              report.status === ABUSE_REPORT_STATUS.OPEN ||
              report.status === ABUSE_REPORT_STATUS.UNDER_REVIEW;
            const isBusy = busyId === report.id;

            return (
              <article
                key={report.id}
                className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        report.status === 'open'
                          ? 'closed'
                          : report.status === 'under_review'
                            ? 'warn'
                            : 'open'
                      }
                      dot
                    >
                      {labels.statuses[report.status]}
                    </Badge>
                    <Badge variant="neutral">{labels.reasons[report.reason]}</Badge>
                    <span className="text-xs font-mono text-muted tabular-nums">
                      #{report.id} · {labels.targetLabel}: {report.targetType} #{report.targetId}
                    </span>
                  </div>
                  <span className="text-xs text-muted tabular-nums">
                    {formatDate(report.createdAt, locale)}
                  </span>
                </div>

                {report.details ? (
                  <p className="rounded-xl border border-white/8 bg-[var(--bg-canvas)]/55 p-3.5 text-sm text-secondary">
                    {report.details}
                  </p>
                ) : null}

                <p className="text-xs text-muted tabular-nums">
                  {labels.reporterLabel}:{' '}
                  {report.reporterId !== null ? `#${report.reporterId}` : labels.anonymousReporter}
                </p>

                {isActionable ? (
                  <div className="space-y-3 border-t border-white/10 pt-3">
                    <div>
                      <label
                        htmlFor={`report-note-${report.id}`}
                        className="mb-1 block text-xs font-medium text-secondary"
                      >
                        {labels.resolutionNoteLabel}
                      </label>
                      <input
                        id={`report-note-${report.id}`}
                        type="text"
                        value={notesById[report.id] ?? ''}
                        disabled={isBusy}
                        placeholder={labels.resolutionNotePlaceholder}
                        onChange={(event) => {
                          setNotesById((prev) => ({ ...prev, [report.id]: event.target.value }));
                        }}
                        className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(flagById[report.id])}
                        disabled={isBusy}
                        onChange={(event) => {
                          setFlagById((prev) => ({ ...prev, [report.id]: event.target.checked }));
                        }}
                        className="h-4 w-4 rounded border-[var(--glass-border)] bg-[var(--bg-canvas)] accent-[var(--accent-alpine)]"
                      />
                      <span>{labels.flagTargetCheckbox}</span>
                    </label>

                    <div className="flex flex-wrap gap-2">
                      {report.status === ABUSE_REPORT_STATUS.OPEN ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            void handleReview(report.id, ABUSE_REPORT_STATUS.UNDER_REVIEW);
                          }}
                        >
                          {labels.markUnderReviewCta}
                        </Button>
                      ) : null}

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          void handleReview(report.id, ABUSE_REPORT_STATUS.RESOLVED_ACTION_TAKEN);
                        }}
                      >
                        {labels.resolveCta}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          void handleReview(report.id, ABUSE_REPORT_STATUS.DISMISSED);
                        }}
                      >
                        {labels.dismissCta}
                      </Button>
                    </div>
                  </div>
                ) : report.resolutionNote ? (
                  <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-secondary">
                    {report.resolutionNote}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
