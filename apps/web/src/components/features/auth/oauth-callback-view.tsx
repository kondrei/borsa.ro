'use client';

import type { OAuthProvider } from '@borsa/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, completeOAuthCallback } from '@/lib/api';
import { buildLoginPath } from '@/lib/auth/redirect';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { useAuth } from './auth-provider';
import { normalizeUnknownError } from './form-errors';

export type OAuthCallbackDictionary = Pick<AuthDictionary, 'common' | 'oauthCallback'>;

export interface OAuthCallbackViewProps {
  locale: ContentLocale;
  dictionary: OAuthCallbackDictionary;
  provider: OAuthProvider;
  code: string | undefined;
  state: string | undefined;
}

export function OAuthCallbackView({
  locale,
  dictionary,
  provider,
  code,
  state,
}: Readonly<OAuthCallbackViewProps>): ReactNode {
  const router = useRouter();
  const { setUser } = useAuth();
  const triggeredRef = useRef(false);

  const hasParams = Boolean(code && code.trim().length > 0 && state && state.trim().length >= 8);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [isProcessing, setIsProcessing] = useState(hasParams);

  useEffect(() => {
    if (!hasParams || !code || !state || triggeredRef.current) {
      return;
    }
    triggeredRef.current = true;

    let cancelled = false;
    void (async () => {
      try {
        const redirectUri =
          typeof window !== 'undefined'
            ? `${window.location.origin}/${locale}/auth/oauth/${provider}/callback`
            : undefined;

        const result = await completeOAuthCallback(provider, {
          code,
          state,
          ...(redirectUri ? { redirectUri } : {}),
        });

        if (cancelled) {
          return;
        }
        setUser(result.user);
        router.replace(`/${locale}/account`);
        router.refresh();
      } catch (err: unknown) {
        if (cancelled) {
          return;
        }
        const problem = normalizeUnknownError(err, dictionary.oauthCallback.errorTitle);
        if (problem.status === 403) {
          router.replace(buildLoginPath(locale, { notice: 'account_suspended' }));
          router.refresh();
          return;
        }
        setError(problem);
        setIsProcessing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    code,
    state,
    hasParams,
    locale,
    provider,
    router,
    setUser,
    dictionary.oauthCallback.errorTitle,
  ]);

  if (!hasParams) {
    return (
      <div className="space-y-5">
        <StatusBanner
          variant="warn"
          title={dictionary.oauthCallback.missingParamsTitle}
          message={dictionary.oauthCallback.missingParamsBody}
        />
        <Link href={`/${locale}/auth/login`} className={buttonClassName('primary', 'md', 'w-full')}>
          {dictionary.oauthCallback.retryLoginCta}
        </Link>
      </div>
    );
  }

  if (isProcessing && !error) {
    return <StatusBanner variant="info" message={dictionary.oauthCallback.processing} />;
  }

  const fallbackMessage =
    error?.status === 501
      ? dictionary.oauthCallback.unconfiguredError
      : error?.status === 403
        ? dictionary.oauthCallback.suspendedError
        : dictionary.oauthCallback.errorTitle;

  return (
    <div className="space-y-5">
      <ProblemBanner
        error={error}
        fallbackMessage={fallbackMessage}
        requestIdLabel={dictionary.common.requestIdLabel}
        rateLimitPrefix={dictionary.common.rateLimitPrefix}
        rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
      />
      <Link href={`/${locale}/auth/login`} className={buttonClassName('primary', 'md', 'w-full')}>
        {dictionary.oauthCallback.retryLoginCta}
      </Link>
    </div>
  );
}
