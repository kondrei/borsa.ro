import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { ForgotPasswordForm } from '@/components/features/auth/forgot-password-form';
import { PAGE_HERO_IMAGES } from '@/components/layout';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export interface ForgotPasswordPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dictionary = getAuthDictionary(locale);
  return {
    title: dictionary.forgotPassword.title,
    description: dictionary.forgotPassword.subtitle,
  };
}

export default async function ForgotPasswordPage({
  params,
}: Readonly<ForgotPasswordPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getAuthDictionary(locale);

  return (
    <AuthShell
      locale={locale}
      title={dictionary.forgotPassword.title}
      subtitle={dictionary.forgotPassword.subtitle}
      backLabel={dictionary.common.backToLogin}
      backHref={`/${locale}/auth/login`}
      heroImageSrc={PAGE_HERO_IMAGES.slopes}
    >
      <ForgotPasswordForm
        locale={locale}
        dictionary={{
          common: dictionary.common,
          forgotPassword: dictionary.forgotPassword,
        }}
      />
    </AuthShell>
  );
}
