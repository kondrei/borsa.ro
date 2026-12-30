import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AcceptInvitationForm } from '@/components/features/auth/accept-invitation-form';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { PAGE_HERO_IMAGES } from '@/components/layout';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export interface AcceptInvitationPageProps {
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
    title: dictionary.acceptInvitation.title,
    description: dictionary.acceptInvitation.subtitle,
  };
}

export default async function AcceptInvitationPage({
  params,
  searchParams,
}: Readonly<AcceptInvitationPageProps>): Promise<ReactNode> {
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
      title={dictionary.acceptInvitation.title}
      subtitle={dictionary.acceptInvitation.subtitle}
      backLabel={dictionary.common.backToHome}
      heroImageSrc={PAGE_HERO_IMAGES.community}
    >
      <AcceptInvitationForm
        locale={locale}
        dictionary={{
          common: dictionary.common,
          acceptInvitation: dictionary.acceptInvitation,
          register: { passwordHint: dictionary.register.passwordHint },
        }}
        token={token}
      />
    </AuthShell>
  );
}
