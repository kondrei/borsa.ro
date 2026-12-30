import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { ResetPasswordForm } from '@/components/features/auth/reset-password-form';
import { PAGE_HERO_IMAGES } from '@/components/layout';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export interface ResetPasswordPageProps {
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
    title: dictionary.resetPassword.title,
    description: dictionary.resetPassword.subtitle,
  };
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: Readonly<ResetPasswordPageProps>): Promise<ReactNode> {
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
      title={dictionary.resetPassword.title}
      subtitle={dictionary.resetPassword.subtitle}
      backLabel={dictionary.common.backToLogin}
      backHref={`/${locale}/auth/login`}
      heroImageSrc={PAGE_HERO_IMAGES.slopes}
    >
      <ResetPasswordForm
        locale={locale}
        dictionary={{
          common: dictionary.common,
          resetPassword: dictionary.resetPassword,
          register: { passwordHint: dictionary.register.passwordHint },
        }}
        token={token}
      />
    </AuthShell>
  );
}
