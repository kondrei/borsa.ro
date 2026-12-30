'use client';

import { VerifyEmailRequestSchema } from '@borsa/shared';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, resendVerificationEmail, verifyAccountEmail } from '@/lib/api';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { useAuth } from './auth-provider';
import { normalizeUnknownError } from './form-errors';

export type VerifyEmailDictionary = Pick<AuthDictionary, 'common' | 'verifyEmail'>;

export interface VerifyEmailViewProps {
  locale: ContentLocale;
  dictionary: VerifyEmailDictionary;
  token: string | undefined;
}

type VerificationState = 'missing' | 'verifying' | 'verified' | 'error';

export function VerifyEmailView({
  locale,
  dictionary,
  token,
}: Readonly<VerifyEmailViewProps>): ReactNode {
  const { isAuthenticated, setUser } = useAuth();
  const hasTriggeredRef = useRef(false);

  const [state, setState] = useState<VerificationState>(
    token && token.trim().length > 0 ? 'verifying' : 'missing',
  );
  const [verifyError, setVerifyError] = useState<ApiProblemError | null>(null);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [resendError, setResendError] = useState<ApiProblemError | null>(null);

  useEffect(() => {
    if (!token || token.trim().length === 0 || hasTriggeredRef.current) {
      return;
    }
    hasTriggeredRef.current = true;

    const parsed = VerifyEmailRequestSchema.safeParse({ token });
    if (!parsed.success) {
      setState('error');
      setVerifyError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: dictionary.verifyEmail.errorTitle,
          status: 400,
          detail: dictionary.verifyEmail.missingTokenBody,
          instance: '/api/auth/verify-email',
          requestId: '',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const result = await verifyAccountEmail(parsed.data);
        if (cancelled) {
          return;
        }
        setUser(result.user);
        setState('verified');
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }
        setVerifyError(normalizeUnknownError(error, dictionary.common.genericError));
        setState('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    token,
    dictionary.common.genericError,
    dictionary.verifyEmail.errorTitle,
    dictionary.verifyEmail.missingTokenBody,
    setUser,
  ]);

  const handleResend = async (): Promise<void> => {
    setResendError(null);
    setResendState('sending');
    try {
      await resendVerificationEmail();
      setResendState('sent');
    } catch (error: unknown) {
      setResendError(normalizeUnknownError(error, dictionary.common.genericError));
      setResendState('idle');
    }
  };

  return (
    <div className="space-y-5">
      {state === 'verifying' ? (
        <StatusBanner variant="info" message={dictionary.verifyEmail.verifying} />
      ) : null}

      {state === 'missing' ? (
        <StatusBanner
          variant="warn"
          title={dictionary.verifyEmail.missingTokenTitle}
          message={dictionary.verifyEmail.missingTokenBody}
        />
      ) : null}

      {state === 'verified' ? (
        <div className="space-y-4">
          <StatusBanner
            variant="success"
            title={dictionary.verifyEmail.successTitle}
            message={dictionary.verifyEmail.successBody}
          />
          <Link
            href={
              isAuthenticated ? `/${locale}/account` : `/${locale}/auth/login?notice=email_verified`
            }
            className={buttonClassName('primary', 'md', 'w-full')}
          >
            {isAuthenticated
              ? dictionary.verifyEmail.goToAccountCta
              : dictionary.common.backToLogin}
          </Link>
        </div>
      ) : null}

      {state === 'error' ? (
        <ProblemBanner
          error={verifyError}
          fallbackMessage={dictionary.verifyEmail.errorTitle}
          requestIdLabel={dictionary.common.requestIdLabel}
          rateLimitPrefix={dictionary.common.rateLimitPrefix}
          rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
        />
      ) : null}

      {state === 'error' || state === 'missing' ? (
        <div className="space-y-3 border-t border-white/10 pt-4">
          {resendState === 'sent' ? (
            <StatusBanner variant="success" message={dictionary.verifyEmail.resendSuccess} />
          ) : null}

          <ProblemBanner
            error={resendError}
            fallbackMessage={dictionary.common.genericError}
            requestIdLabel={dictionary.common.requestIdLabel}
            rateLimitPrefix={dictionary.common.rateLimitPrefix}
            rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
          />

          {isAuthenticated ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              className="w-full"
              disabled={resendState === 'sending' || resendState === 'sent'}
              onClick={() => {
                void handleResend();
              }}
            >
              {resendState === 'sending'
                ? dictionary.common.submitting
                : dictionary.verifyEmail.resendCta}
            </Button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted">{dictionary.verifyEmail.resendRequiresAuth}</p>
              <Link
                href={`/${locale}/auth/login`}
                className={buttonClassName('outline', 'md', 'w-full')}
              >
                {dictionary.common.backToLogin}
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
