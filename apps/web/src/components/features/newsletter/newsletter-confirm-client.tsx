'use client';

import { ConfirmNewsletterRequestSchema, type NewsletterActionResponse } from '@borsa/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, confirmNewsletterSubscription } from '@/lib/api';
import type { ContentLocale } from '@/lib/i18n/config';
import type { NewsletterDictionary } from '@/lib/i18n/newsletter-dictionary';

export type NewsletterConfirmLabels = NewsletterDictionary['confirm'];

export interface NewsletterConfirmClientProps {
  readonly locale: ContentLocale;
  readonly token: string | null;
  readonly labels: NewsletterConfirmLabels;
}

export function NewsletterConfirmClient({
  locale,
  token,
  labels,
}: Readonly<NewsletterConfirmClientProps>): ReactNode {
  const [state, setState] = useState<'idle' | 'loading' | 'confirmed' | 'error'>('idle');
  const [response, setResponse] = useState<NewsletterActionResponse | null>(null);
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);

  const parsedToken = token ? ConfirmNewsletterRequestSchema.safeParse({ token }) : null;
  const hasValidToken = Boolean(parsedToken?.success);

  const runConfirm = useCallback(async (): Promise<void> => {
    if (!parsedToken?.success) {
      return;
    }
    setState('loading');
    setApiError(null);
    try {
      const result = await confirmNewsletterSubscription(parsedToken.data);
      setResponse(result);
      setState('confirmed');
    } catch (error: unknown) {
      if (error instanceof ApiProblemError) {
        setApiError(error);
      }
      setState('error');
    }
  }, [parsedToken]);

  useEffect(() => {
    if (hasValidToken && state === 'idle') {
      void runConfirm();
    }
  }, [hasValidToken, state, runConfirm]);

  return (
    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl sm:p-8">
      <h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">{labels.title}</h1>

      <div className="mt-5 space-y-4">
        {!hasValidToken ? (
          <StatusBanner
            variant="error"
            title={labels.missingTokenTitle}
            message={labels.missingTokenDetail}
          />
        ) : state === 'loading' || state === 'idle' ? (
          <p className="text-sm text-secondary">{labels.loadingMessage}</p>
        ) : state === 'confirmed' ? (
          <StatusBanner
            variant="success"
            title={labels.successTitle}
            message={response?.message || labels.successDetail}
          />
        ) : apiError ? (
          <ProblemBanner
            error={apiError}
            requestIdLabel="Request ID"
            rateLimitPrefix="Retry in"
            rateLimitSecondsSuffix="s"
          />
        ) : (
          <StatusBanner
            variant="error"
            title={labels.expiredOrInvalidTitle}
            message={labels.missingTokenDetail}
          />
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {state === 'error' && hasValidToken ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                void runConfirm();
              }}
            >
              {labels.retryButton}
            </Button>
          ) : null}
          <Link href={`/${locale}`} className={buttonClassName('primary', 'md')}>
            {labels.backHomeCta}
          </Link>
        </div>
      </div>
    </div>
  );
}
