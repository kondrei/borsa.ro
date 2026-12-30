import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { VerifyEmailView } from '@/components/features/auth/verify-email-view';
import { PAGE_HERO_IMAGES } from '@/components/layout';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export interface VerifyEmailPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dictionary = getAuthDictionary(locale);
  return {
    title: dictionary.verifyEmail.title,
    description: dictionary.verifyEmail.subtitle,
  };
}

export default async function VerifyEmailPage({
  params,
  searchParams,
}: Readonly<VerifyEmailPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const resolvedSearch = await searchParams;
  const rawToken = resolvedSearch.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;
  const dictionary = getAuthDictionary(locale);

  return (
    <AuthShell
      locale={locale}
      title={dictionary.verifyEmail.title}
      subtitle={dictionary.verifyEmail.subtitle}
      backLabel={dictionary.common.backToHome}
      heroImageSrc={PAGE_HERO_IMAGES.chalets}
    >
      <VerifyEmailView
        locale={locale}
        dictionary={{
          common: dictionary.common,
          verifyEmail: dictionary.verifyEmail,
        }}
        token={token}
      />
    </AuthShell>
  );
}
