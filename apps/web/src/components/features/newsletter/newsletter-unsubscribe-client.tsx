'use client';

import { UnsubscribeNewsletterRequestSchema, type NewsletterActionResponse } from '@borsa/shared';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Button, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, unsubscribeFromNewsletter } from '@/lib/api';
import type { ContentLocale } from '@/lib/i18n/config';
import type { NewsletterDictionary } from '@/lib/i18n/newsletter-dictionary';

export type NewsletterUnsubscribeLabels = NewsletterDictionary['unsubscribe'];

export interface NewsletterUnsubscribeClientProps {
  readonly locale: ContentLocale;
  readonly token: string | null;
  readonly labels: NewsletterUnsubscribeLabels;
}

export function NewsletterUnsubscribeClient({
  locale,
  token,
  labels,
}: Readonly<NewsletterUnsubscribeClientProps>): ReactNode {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<NewsletterActionResponse | null>(null);
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);

  const parsedToken = token ? UnsubscribeNewsletterRequestSchema.safeParse({ token }) : null;
  const hasValidToken = Boolean(parsedToken?.success);

  const handleUnsubscribe = async (): Promise<void> => {
    if (!parsedToken?.success) {
      return;
    }
    setIsSubmitting(true);
    setApiError(null);
    try {
      const response = await unsubscribeFromNewsletter(parsedToken.data);
      setResult(response);
    } catch (error: unknown) {
      if (error instanceof ApiProblemError) {
        setApiError(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl sm:p-8">
      <h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">{labels.title}</h1>
      <p className="mt-2 text-sm text-secondary">{labels.subtitle}</p>

      <div className="mt-6 space-y-4">
        {!hasValidToken ? (
          <StatusBanner
            variant="error"
            title={labels.missingTokenTitle}
            message={labels.missingTokenDetail}
          />
        ) : result ? (
          <StatusBanner
            variant="success"
            title={labels.successTitle}
            message={result.message || labels.successDetail}
          />
        ) : (
          <>
            {apiError ? (
              <ProblemBanner
                error={apiError}
                requestIdLabel="Request ID"
                rateLimitPrefix="Retry in"
                rateLimitSecondsSuffix="s"
              />
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={isSubmitting}
                onClick={() => {
                  void handleUnsubscribe();
                }}
              >
                {isSubmitting ? labels.submittingButton : labels.confirmButton}
              </Button>
              <Link
                href={`/${locale}/newsletter/preferences?token=${encodeURIComponent(token?.trim() ?? '')}`}
                className={buttonClassName('outline', 'md')}
              >
                {labels.preferencesCta}
              </Link>
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
          <Link href={`/${locale}`} className={buttonClassName('outline', 'sm')}>
            {labels.backHomeCta}
          </Link>
          {result ? (
            <Link
              href={`/${locale}#footer-newsletter`}
              className="text-xs text-muted underline underline-offset-4 hover:text-primary"
            >
              {labels.resubscribeCta}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
