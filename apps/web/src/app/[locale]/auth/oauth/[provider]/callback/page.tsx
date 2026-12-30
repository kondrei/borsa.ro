import { OAuthProviderSchema } from '@borsa/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { OAuthCallbackView } from '@/components/features/auth/oauth-callback-view';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export interface OAuthCallbackPageProps {
  params: Promise<{ locale: string; provider: string }>;
  searchParams: Promise<{ code?: string | string[]; state?: string | string[] }>;
}

function readSingleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dictionary = getAuthDictionary(locale);
  return {
    title: dictionary.oauthCallback.title,
  };
}

export default async function OAuthCallbackPage({
  params,
  searchParams,
}: Readonly<OAuthCallbackPageProps>): Promise<ReactNode> {
  const { locale, provider: rawProvider } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const parsedProvider = OAuthProviderSchema.safeParse(rawProvider);
  if (!parsedProvider.success) {
    notFound();
  }

  const resolvedSearch = await searchParams;
  const code = readSingleParam(resolvedSearch.code);
  const state = readSingleParam(resolvedSearch.state);
  const dictionary = getAuthDictionary(locale);

  return (
    <AuthShell
      locale={locale}
      title={dictionary.oauthCallback.title}
      subtitle={dictionary.oauthCallback.processing}
      backLabel={dictionary.common.backToLogin}
      backHref={`/${locale}/auth/login`}
    >
      <OAuthCallbackView
        locale={locale}
        dictionary={{
          common: dictionary.common,
          oauthCallback: dictionary.oauthCallback,
        }}
        provider={parsedProvider.data}
        code={code}
        state={state}
      />
    </AuthShell>
  );
}
