'use client';

import {
  COMMUNITY_POST_KIND,
  COMMUNITY_POST_KINDS,
  COMMUNITY_POST_STATUS,
  CreateModerationDecisionRequestSchema,
  MODERATION_DECISION_ACTION,
  type CommunityPostDetailResponse,
  type CommunityPostKind,
  type ModerationDecisionAction,
  type ModerationDecisionResponse,
} from '@borsa/shared';
import { CheckCircle2, Eye, Flag, RefreshCw, ShieldAlert, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, ProblemBanner, StatusBanner } from '@/components/ui';
import {
  ApiProblemError,
  fetchModerationQueue,
  fetchPostModerationDecisions,
  submitModerationDecision,
} from '@/lib/api';
import type { ContentLocale, ModerationDashboardLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { normalizeUnknownError } from '../auth/form-errors';

export interface ModerationPostsPanelProps {
  readonly locale: ContentLocale;
  readonly labels: ModerationDashboardLabels['posts'];
  readonly genericError: string;
  readonly requestIdLabel: string;
}

type QueueStatusFilter = '' | 'pending_review' | 'flagged';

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

export function ModerationPostsPanel({
  locale,
  labels,
  genericError,
  requestIdLabel,
}: Readonly<ModerationPostsPanelProps>): ReactNode {
  const [statusFilter, setStatusFilter] = useState<QueueStatusFilter>('');
  const [kindFilter, setKindFilter] = useState<'' | CommunityPostKind>('');
  const [items, setItems] = useState<readonly CommunityPostDetailResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedPost, setSelectedPost] = useState<CommunityPostDetailResponse | null>(null);
  const [decisions, setDecisions] = useState<readonly ModerationDecisionResponse[]>([]);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadQueue = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchModerationQueue({
        page: 1,
        limit: 30,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(kindFilter ? { kind: kindFilter } : {}),
      });
      setItems(result.items);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsLoading(false);
    }
  }, [genericError, kindFilter, statusFilter]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleInspect = async (post: CommunityPostDetailResponse): Promise<void> => {
    setSelectedPost(post);
    setReason('');
    setActionError(null);
    setDecisions([]);
    try {
      const history = await fetchPostModerationDecisions(post.id);
      setDecisions(history);
    } catch {
      // Non-blocking history lookup
    }
  };

  const handleDecision = async (action: ModerationDecisionAction): Promise<void> => {
    if (!selectedPost) return;
    setActionError(null);
    setNotice(null);

    const trimmedReason = reason.trim();
    const candidate = {
      action,
      ...(trimmedReason.length > 0 ? { reason: trimmedReason } : {}),
    };

    const parsed = CreateModerationDecisionRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setActionError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: parsed.error.issues[0]?.message ?? genericError,
          instance: `/api/moderation/posts/${selectedPost.id}/decisions`,
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await submitModerationDecision(selectedPost.id, parsed.data);
      setNotice(labels.actionSuccessNotice);
      setSelectedPost(null);
      setReason('');
      await loadQueue();
    } catch (err: unknown) {
      setActionError(normalizeUnknownError(err, genericError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters & Header */}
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
              void loadQueue();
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
                setStatusFilter(event.target.value as QueueStatusFilter);
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">{labels.allFilter}</option>
              <option value={COMMUNITY_POST_STATUS.PENDING_REVIEW}>
                {labels.statuses.pending_review}
              </option>
              <option value={COMMUNITY_POST_STATUS.FLAGGED}>{labels.statuses.flagged}</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-secondary">
            <span>{labels.filterKindLabel}</span>
            <select
              aria-label={labels.filterKindLabel}
              value={kindFilter}
              onChange={(event) => {
                setKindFilter(event.target.value as '' | CommunityPostKind);
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">{labels.allFilter}</option>
              {COMMUNITY_POST_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {labels.kinds[kind]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      <ProblemBanner error={error} fallbackMessage={genericError} requestIdLabel={requestIdLabel} />

      {/* Queue List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-8 text-center text-sm text-muted">
            {labels.loading}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-8 text-center text-sm text-muted">
            {labels.empty}
          </div>
        ) : (
          items.map((post) => {
            const isMemorial = post.kind === COMMUNITY_POST_KIND.MEMORIAL;
            return (
              <article
                key={post.id}
                data-memorial={isMemorial ? 'true' : undefined}
                className={cn(
                  'rounded-2xl border border-[var(--glass-border)] p-5 transition-colors',
                  isMemorial
                    ? 'bg-[var(--memorial-surface)]'
                    : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]/80',
                )}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={post.status === 'flagged' ? 'closed' : 'warn'} dot>
                        {labels.statuses[post.status]}
                      </Badge>
                      <Badge variant={isMemorial ? 'neutral' : 'alpine'}>
                        {labels.kinds[post.kind]}
                      </Badge>
                      <span className="text-xs font-mono text-muted tabular-nums">
                        #{post.id} · {labels.authorLabel} #{post.authorId}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-primary">
                      {post.title}
                    </h2>
                    <p className="line-clamp-2 text-sm text-secondary">{post.body}</p>
                    <p className="text-xs text-muted tabular-nums">
                      {formatDate(post.submittedAt ?? post.createdAt, locale)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void handleInspect(post);
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {labels.inspectCta}
                  </Button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Inspection Drawer */}
      {selectedPost ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
        >
          <div
            className={cn(
              'h-full w-full max-w-2xl overflow-y-auto border-l border-[var(--glass-border)] p-6 shadow-2xl space-y-6',
              selectedPost.kind === COMMUNITY_POST_KIND.MEMORIAL
                ? 'bg-[var(--memorial-surface)]'
                : 'bg-[var(--bg-surface)]',
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={selectedPost.status === 'flagged' ? 'closed' : 'warn'} dot>
                    {labels.statuses[selectedPost.status]}
                  </Badge>
                  <Badge variant="neutral">{labels.kinds[selectedPost.kind]}</Badge>
                  <span className="text-xs font-mono text-muted tabular-nums">
                    #{selectedPost.id}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-primary">
                  {selectedPost.title}
                </h2>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={labels.closeDrawerCta}
                onClick={() => {
                  setSelectedPost(null);
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-4 text-sm leading-relaxed text-secondary whitespace-pre-wrap">
              {selectedPost.body}
            </div>

            {/* Privileged Contact Info */}
            <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/50 p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {labels.contactSectionTitle}
              </h3>
              {selectedPost.contactName ||
              selectedPost.contactPhone ||
              selectedPost.contactEmail ? (
                <dl className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                  {selectedPost.contactName ? (
                    <div>
                      <dt className="text-muted">Nume</dt>
                      <dd className="text-primary">{selectedPost.contactName}</dd>
                    </div>
                  ) : null}
                  {selectedPost.contactPhone ? (
                    <div>
                      <dt className="text-muted">Telefon</dt>
                      <dd className="font-mono text-primary tabular-nums">
                        {selectedPost.contactPhone}
                      </dd>
                    </div>
                  ) : null}
                  {selectedPost.contactEmail ? (
                    <div className="sm:col-span-2">
                      <dt className="text-muted">Email</dt>
                      <dd className="text-primary">{selectedPost.contactEmail}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : (
                <p className="text-xs text-muted">{labels.noContactLabel}</p>
              )}
            </div>

            {/* Memorial Family-Consent Metadata (rendered respectfully on --memorial-surface) */}
            {selectedPost.kind === COMMUNITY_POST_KIND.MEMORIAL && selectedPost.memorialConsent ? (
              <div
                data-testid="memorial-consent-card"
                className="rounded-xl border border-slate-500/30 bg-[var(--memorial-surface)] p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-300"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-primary">
                      {labels.memorialConsentTitle}
                    </h3>
                    <p className="text-xs text-muted">{labels.memorialConsentSubtitle}</p>
                  </div>
                </div>
                <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-muted">{labels.familyContactNameLabel}</dt>
                    <dd className="font-medium text-primary">
                      {selectedPost.memorialConsent.familyContactName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">{labels.familyRelationshipLabel}</dt>
                    <dd className="font-medium text-primary">
                      {selectedPost.memorialConsent.familyRelationship}
                    </dd>
                  </div>
                  {selectedPost.memorialConsent.familyContactPhone ? (
                    <div>
                      <dt className="text-muted">{labels.familyPhoneLabel}</dt>
                      <dd className="font-mono text-primary tabular-nums">
                        {selectedPost.memorialConsent.familyContactPhone}
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-muted">{labels.recordedAtLabel}</dt>
                    <dd className="text-secondary tabular-nums">
                      {formatDate(selectedPost.memorialConsent.recordedAt, locale)}
                    </dd>
                  </div>
                  {selectedPost.memorialConsent.notes ? (
                    <div className="sm:col-span-2">
                      <dt className="text-muted">{labels.familyNotesLabel}</dt>
                      <dd className="text-secondary">{selectedPost.memorialConsent.notes}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ) : null}

            {/* Moderation Action Form */}
            <div className="space-y-4 border-t border-white/10 pt-4">
              <h3 className="font-display text-base font-semibold text-primary">
                {labels.decisionSectionTitle}
              </h3>

              <ProblemBanner
                error={actionError}
                fallbackMessage={genericError}
                requestIdLabel={requestIdLabel}
              />

              <div>
                <label
                  htmlFor="moderation-decision-reason"
                  className="mb-1.5 block text-xs font-medium text-secondary"
                >
                  {labels.decisionReasonLabel}
                </label>
                <textarea
                  id="moderation-decision-reason"
                  rows={3}
                  value={reason}
                  disabled={isSubmitting}
                  placeholder={labels.decisionReasonPlaceholder}
                  onChange={(event) => {
                    setReason(event.target.value);
                  }}
                  className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => {
                    void handleDecision(MODERATION_DECISION_ACTION.APPROVE);
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {labels.approveCta}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  className="border-[var(--status-closed)]/40 text-red-200 hover:bg-red-950/50"
                  onClick={() => {
                    void handleDecision(MODERATION_DECISION_ACTION.REJECT);
                  }}
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  {labels.rejectCta}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  className="border-[var(--status-caution)]/40 text-amber-200 hover:bg-amber-950/40"
                  onClick={() => {
                    void handleDecision(MODERATION_DECISION_ACTION.FLAG);
                  }}
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  {labels.flagCta}
                </Button>
              </div>
            </div>

            {/* Decision History */}
            <div className="space-y-2 border-t border-white/10 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {labels.historyTitle}
              </h3>
              {decisions.length === 0 ? (
                <p className="text-xs text-muted">{labels.historyEmpty}</p>
              ) : (
                <ul className="space-y-2">
                  {decisions.map((decision) => (
                    <li
                      key={decision.id}
                      className="rounded-lg border border-white/8 bg-[var(--bg-canvas)]/50 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-primary">
                          {decision.action} ({decision.previousStatus} → {decision.nextStatus})
                        </span>
                        <span className="text-muted tabular-nums">
                          {formatDate(decision.createdAt, locale)}
                        </span>
                      </div>
                      {decision.reason ? <p className="text-secondary">{decision.reason}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
