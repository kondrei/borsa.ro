'use client';

import {
  CreateBusinessClaimRequestSchema,
  type BusinessClaimResponse,
  type BusinessClaimStatus,
} from '@borsa/shared';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '@/components/features/auth/auth-provider';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonClassName } from '@/components/ui/button';
import { GlassPanel } from '@/components/ui/glass-panel';
import { ProblemBanner } from '@/components/ui/problem-banner';
import {
  ApiProblemError,
  fetchMyBusinessClaims,
  submitBusinessClaim,
  withdrawBusinessClaim,
} from '@/lib/api';
import { buildLoginPath } from '@/lib/auth/redirect';
import type { ContentLocale } from '@/lib/i18n';

export interface ClaimWidgetLabels {
  readonly heading: string;
  readonly description: string;
  readonly alreadyOwnedTitle: string;
  readonly alreadyOwnedDetail: string;
  readonly signInPrompt: string;
  readonly signInCta: string;
  readonly evidenceLabel: string;
  readonly evidencePlaceholder: string;
  readonly evidenceHint: string;
  readonly evidenceMinLengthError: string;
  readonly submitCta: string;
  readonly submittingCta: string;
  readonly submitSuccessTitle: string;
  readonly submitSuccessDetail: string;
  readonly withdrawCta: string;
  readonly withdrawingCta: string;
  readonly withdrawSuccess: string;
  readonly existingClaimLabel: string;
  readonly reviewNoteLabel: string;
  readonly requestIdLabel: string;
  readonly rateLimitPrefix: string;
  readonly rateLimitSecondsSuffix: string;
  readonly statuses: Record<BusinessClaimStatus, string>;
}

export interface BusinessClaimWidgetProps {
  locale: ContentLocale;
  businessId: number;
  businessSlug: string;
  ownerId: number | null;
  labels: ClaimWidgetLabels;
}

const STATUS_VARIANT_MAP: Record<BusinessClaimStatus, BadgeVariant> = {
  pending: 'warn',
  approved: 'open',
  rejected: 'closed',
  withdrawn: 'neutral',
};

export function BusinessClaimWidget({
  locale,
  businessId,
  businessSlug,
  ownerId,
  labels,
}: Readonly<BusinessClaimWidgetProps>): ReactNode {
  const { isAuthenticated, isHydrating, handleSessionFailure } = useAuth();
  const [claims, setClaims] = useState<readonly BusinessClaimResponse[]>([]);
  const [isLoadingClaims, setIsLoadingClaims] = useState<boolean>(false);
  const [evidenceNote, setEvidenceNote] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [problem, setProblem] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || ownerId !== null) {
      return;
    }

    let cancelled = false;
    setIsLoadingClaims(true);

    void (async () => {
      try {
        const result = await fetchMyBusinessClaims(1, 50);
        if (!cancelled) {
          setClaims(result.items.filter((item) => item.businessListingId === businessId));
        }
      } catch {
        // Non-blocking: user can still submit a claim; backend enforces 409 if duplicate.
      } finally {
        if (!cancelled) {
          setIsLoadingClaims(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, businessId, ownerId]);

  if (ownerId !== null) {
    return (
      <GlassPanel padding="md" className="space-y-2 border-emerald-400/25">
        <div className="flex items-center gap-2 text-emerald-200">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold">{labels.alreadyOwnedTitle}</h2>
        </div>
        <p className="text-sm text-secondary">{labels.alreadyOwnedDetail}</p>
      </GlassPanel>
    );
  }

  const activeClaim = claims.find((claim) => claim.status === 'pending') ?? claims[0] ?? null;

  const loginHref = buildLoginPath(locale, { next: `/${locale}/firme/${businessSlug}` });

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setValidationError(null);
    setProblem(null);
    setNotice(null);

    const parsed = CreateBusinessClaimRequestSchema.safeParse({
      businessListingId: businessId,
      evidenceNote,
    });
    if (!parsed.success) {
      setValidationError(labels.evidenceMinLengthError);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await submitBusinessClaim(parsed.data);
      setClaims((prev) => [created, ...prev]);
      setEvidenceNote('');
      setNotice(labels.submitSuccessDetail);
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      if (error instanceof ApiProblemError) {
        setProblem(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleWithdraw(claimId: number): Promise<void> {
    setProblem(null);
    setNotice(null);
    setIsWithdrawing(true);

    try {
      const updated = await withdrawBusinessClaim(claimId);
      setClaims((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(labels.withdrawSuccess);
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      if (error instanceof ApiProblemError) {
        setProblem(error);
      }
    } finally {
      setIsWithdrawing(false);
    }
  }

  return (
    <GlassPanel padding="md" className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold text-primary">{labels.heading}</h2>
        <p className="text-sm leading-relaxed text-secondary">{labels.description}</p>
      </div>

      <ProblemBanner
        error={problem}
        requestIdLabel={labels.requestIdLabel}
        rateLimitPrefix={labels.rateLimitPrefix}
        rateLimitSecondsSuffix={labels.rateLimitSecondsSuffix}
      />

      {notice ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-2.5 text-sm text-emerald-100"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      {isHydrating ? (
        <div className="h-20 animate-pulse rounded-xl bg-white/5" />
      ) : !isAuthenticated ? (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm text-secondary">{labels.signInPrompt}</p>
          <Link
            href={loginHref}
            data-testid="claim-login-cta"
            className={buttonClassName('primary', 'sm', 'rounded-xl')}
          >
            {labels.signInCta}
          </Link>
        </div>
      ) : isLoadingClaims ? (
        <div className="h-20 animate-pulse rounded-xl bg-white/5" />
      ) : activeClaim && activeClaim.status === 'pending' ? (
        <div
          data-testid="pending-claim-card"
          className="space-y-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {labels.existingClaimLabel}
            </span>
            <Badge variant={STATUS_VARIANT_MAP[activeClaim.status]}>
              {labels.statuses[activeClaim.status]}
            </Badge>
          </div>
          <p className="text-sm text-primary">{activeClaim.evidenceNote}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isWithdrawing}
            onClick={() => {
              void handleWithdraw(activeClaim.id);
            }}
            data-testid="withdraw-claim-button"
            className="border-red-400/35 text-red-200 hover:bg-red-500/15"
          >
            {isWithdrawing ? labels.withdrawingCta : labels.withdrawCta}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {activeClaim ? (
            <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-secondary">{labels.existingClaimLabel}</span>
                <Badge variant={STATUS_VARIANT_MAP[activeClaim.status]}>
                  {labels.statuses[activeClaim.status]}
                </Badge>
              </div>
              {activeClaim.reviewNote ? (
                <p className="text-muted">
                  {labels.reviewNoteLabel}: {activeClaim.reviewNote}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor={`claim-evidence-${businessId}`}
              className="block text-xs font-semibold text-secondary"
            >
              {labels.evidenceLabel}
            </label>
            <textarea
              id={`claim-evidence-${businessId}`}
              name="evidenceNote"
              rows={3}
              value={evidenceNote}
              onChange={(event) => {
                setEvidenceNote(event.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              placeholder={labels.evidencePlaceholder}
              aria-invalid={validationError !== null}
              className="w-full rounded-xl border border-white/15 bg-[var(--bg-canvas)]/75 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
            />
            <p className="text-xs text-muted">{labels.evidenceHint}</p>
            {validationError ? (
              <p role="alert" className="text-xs font-medium text-red-300">
                {validationError}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            data-testid="submit-claim-button"
          >
            {isSubmitting ? labels.submittingCta : labels.submitCta}
          </Button>
        </form>
      )}
    </GlassPanel>
  );
}
