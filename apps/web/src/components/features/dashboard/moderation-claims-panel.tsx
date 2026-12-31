'use client';

import {
  BUSINESS_CLAIM_STATUS,
  BUSINESS_CLAIM_STATUSES,
  ReviewBusinessClaimRequestSchema,
  type BusinessClaimResponse,
  type BusinessClaimStatus,
} from '@borsa/shared';
import { CheckCircle2, Info, RefreshCw, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, ProblemBanner, StatusBanner } from '@/components/ui';
import { ApiProblemError, fetchModerationClaims, reviewBusinessClaim } from '@/lib/api';
import type { ContentLocale, ModerationDashboardLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { normalizeUnknownError } from '../auth/form-errors';

export interface ModerationClaimsPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ModerationDashboardLabels['claims'];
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

export function ModerationClaimsPanel({
  locale,
  labels,
  genericError,
  requestIdLabel,
}: Readonly<ModerationClaimsPanelProps>): ReactNode {
  const [statusFilter, setStatusFilter] = useState<'' | BusinessClaimStatus>(
    BUSINESS_CLAIM_STATUS.PENDING,
  );
  const [items, setItems] = useState<readonly BusinessClaimResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadClaims = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchModerationClaims({
        page: 1,
        limit: 30,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setItems(result.items);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsLoading(false);
    }
  }, [genericError, statusFilter]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  const handleReview = async (
    claimId: number,
    decision: 'approved' | 'rejected',
  ): Promise<void> => {
    setError(null);
    setNotice(null);

    const reviewNote = (notesById[claimId] ?? '').trim();
    if (decision === BUSINESS_CLAIM_STATUS.REJECTED && reviewNote.length < 3) {
      setError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: labels.rejectReasonRequiredError,
          instance: `/api/moderation/claims/${claimId}/review`,
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    const parsed = ReviewBusinessClaimRequestSchema.safeParse({
      decision,
      ...(reviewNote.length > 0 ? { reviewNote } : {}),
    });

    if (!parsed.success) {
      setError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: parsed.error.issues[0]?.message ?? genericError,
          instance: `/api/moderation/claims/${claimId}/review`,
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    setBusyId(claimId);
    try {
      await reviewBusinessClaim(claimId, parsed.data);
      setNotice(labels.reviewedNotice);
      await loadClaims();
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
              void loadClaims();
            }}
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5', isLoading ? 'animate-spin' : undefined)}
              aria-hidden="true"
            />
            {labels.refreshCta}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <label className="flex items-center gap-2 text-xs text-secondary">
            <span>{labels.filterStatusLabel}</span>
            <select
              aria-label={labels.filterStatusLabel}
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as '' | BusinessClaimStatus);
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">{labels.allFilter}</option>
              {BUSINESS_CLAIM_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {labels.statuses[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Transactional Role-Promotion Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-alpine)]/35 bg-sky-950/30 px-4 py-3 text-xs text-sky-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-alpine)]" aria-hidden="true" />
        <span>{labels.promotionNotice}</span>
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
          {items.map((claim) => {
            const isPending = claim.status === BUSINESS_CLAIM_STATUS.PENDING;
            const isBusy = busyId === claim.id;

            return (
              <article
                key={claim.id}
                className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        claim.status === 'pending'
                          ? 'warn'
                          : claim.status === 'approved'
                            ? 'open'
                            : 'closed'
                      }
                      dot
                    >
                      {labels.statuses[claim.status]}
                    </Badge>
                    <span className="text-sm font-semibold text-primary tabular-nums">
                      {labels.listingIdLabel}
                      {claim.businessListingId}
                    </span>
                    <span className="text-xs font-mono text-muted tabular-nums">
                      {labels.claimantLabel}
                      {claim.claimantUserId}
                    </span>
                  </div>
                  <span className="text-xs text-muted tabular-nums">
                    {formatDate(claim.createdAt, locale)}
                  </span>
                </div>

                <div className="rounded-xl border border-white/8 bg-[var(--bg-canvas)]/55 p-3.5 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    {labels.evidenceLabel}
                  </p>
                  <p className="text-sm text-secondary">{claim.evidenceNote}</p>
                </div>

                {isPending ? (
                  <div className="space-y-3 border-t border-white/10 pt-3">
                    <div>
                      <label
                        htmlFor={`claim-note-${claim.id}`}
                        className="mb-1 block text-xs font-medium text-secondary"
                      >
                        {labels.reviewNoteLabel}
                      </label>
                      <input
                        id={`claim-note-${claim.id}`}
                        type="text"
                        value={notesById[claim.id] ?? ''}
                        disabled={isBusy}
                        placeholder={labels.reviewNotePlaceholder}
                        onChange={(event) => {
                          setNotesById((prev) => ({ ...prev, [claim.id]: event.target.value }));
                        }}
                        className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          void handleReview(claim.id, BUSINESS_CLAIM_STATUS.APPROVED);
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        {labels.approveCta}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        className="border-[var(--status-closed)]/40 text-red-200 hover:bg-red-950/50"
                        onClick={() => {
                          void handleReview(claim.id, BUSINESS_CLAIM_STATUS.REJECTED);
                        }}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {labels.rejectCta}
                      </Button>
                    </div>
                  </div>
                ) : claim.reviewNote ? (
                  <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-secondary">
                    {claim.reviewNote}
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
