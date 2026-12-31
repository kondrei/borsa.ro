'use client';

import {
  ABUSE_REPORT_REASON,
  ABUSE_REPORT_REASONS,
  CreateAbuseReportRequestSchema,
  MODERATION_TARGET_TYPE,
  type AbuseReportReason,
} from '@borsa/shared';
import { Flag, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '@/components/features/auth/auth-provider';
import { Button, FormField, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, submitAbuseReport } from '@/lib/api';
import { buildLoginPath } from '@/lib/auth/redirect';
import type { CommunityDictionary } from '@/lib/i18n/community-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';

export type AbuseReportModalLabels = CommunityDictionary['abuseReport'];

export interface AbuseReportModalProps {
  readonly locale: ContentLocale;
  readonly postId: number;
  readonly labels: AbuseReportModalLabels;
}

export function AbuseReportModal({
  locale,
  postId,
  labels,
}: Readonly<AbuseReportModalProps>): ReactNode {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState<AbuseReportReason>(ABUSE_REPORT_REASON.SPAM);
  const [details, setDetails] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleClose = (): void => {
    setIsOpen(false);
    setValidationMessage(null);
    setApiError(null);
    triggerRef.current?.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setValidationMessage(null);
    setApiError(null);

    const trimmedDetails = details.trim();
    const candidate = {
      targetType: MODERATION_TARGET_TYPE.COMMUNITY_POST,
      targetId: postId,
      reason,
      ...(trimmedDetails.length > 0 ? { details: trimmedDetails } : {}),
    };

    const parsed = CreateAbuseReportRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setValidationMessage(labels.validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await submitAbuseReport(parsed.data);
      setSubmitted(true);
      setDetails('');
    } catch (error: unknown) {
      if (error instanceof ApiProblemError) {
        setApiError(error);
      } else {
        setValidationMessage(labels.validationError);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const loginHref = buildLoginPath(locale, { next: `/${locale}/comunitate/${postId}` });

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setSubmitted(false);
          setApiError(null);
          setValidationMessage(null);
          setIsOpen(true);
        }}
        className={buttonClassName('ghost', 'sm')}
      >
        <Flag className="h-4 w-4" aria-hidden="true" />
        {labels.triggerLabel}
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="abuse-report-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label={labels.closeAriaLabel}
            onClick={handleClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 shadow-2xl shadow-black/70">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="abuse-report-dialog-title"
                  className="font-display text-lg font-semibold text-primary"
                >
                  {labels.title}
                </h2>
                <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label={labels.closeAriaLabel}
                onClick={handleClose}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-slate-900/60 text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-5 space-y-4">
                <StatusBanner
                  variant="success"
                  title={labels.successTitle}
                  message={labels.successDetail}
                />
                <div className="flex justify-end">
                  <Button type="button" variant="primary" size="sm" onClick={handleClose}>
                    {labels.cancelButton}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
                {apiError ? (
                  <ProblemBanner
                    error={apiError}
                    requestIdLabel="Request ID"
                    rateLimitPrefix="Retry in"
                    rateLimitSecondsSuffix="s"
                  />
                ) : null}
                {validationMessage ? (
                  <StatusBanner variant="error" message={validationMessage} />
                ) : null}

                {apiError?.status === 401 || !user ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/50 px-3.5 py-2.5 text-xs text-secondary">
                    <span>{labels.signInPrompt}</span>
                    <Link
                      href={loginHref}
                      className={buttonClassName('glass', 'sm', 'rounded-lg text-xs')}
                    >
                      {labels.signInCta}
                    </Link>
                  </div>
                ) : null}

                <FormField label={labels.reasonLabel} id="abuse-report-reason" required>
                  <select
                    id="abuse-report-reason"
                    value={reason}
                    onChange={(event) => {
                      const next = event.target.value as AbuseReportReason;
                      setReason(next);
                    }}
                    className="h-11 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
                  >
                    {ABUSE_REPORT_REASONS.map((reasonKey) => (
                      <option key={reasonKey} value={reasonKey} className="bg-slate-950">
                        {labels.reasons[reasonKey]}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  label={labels.detailsLabel}
                  id="abuse-report-details"
                  hint={labels.detailsHint}
                >
                  <textarea
                    id="abuse-report-details"
                    rows={4}
                    maxLength={1000}
                    value={details}
                    onChange={(event) => {
                      setDetails(event.target.value);
                    }}
                    placeholder={labels.detailsPlaceholder}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
                  />
                </FormField>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
                    {labels.cancelButton}
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
                    {isSubmitting ? labels.submittingButton : labels.submitButton}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
