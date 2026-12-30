import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { RegisterForm } from '@/components/features/auth/register-form';
import { PAGE_HERO_IMAGES } from '@/components/layout';
import { sanitizeNextPath } from '@/lib/auth/redirect';
import { getServerSession } from '@/lib/auth/server-session';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface RegisterPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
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
    title: dictionary.register.title,
    description: dictionary.register.subtitle,
  };
}

export default async function RegisterPage({
  params,
  searchParams,
}: Readonly<RegisterPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const resolvedSearch = await searchParams;
  const rawNext = readSingleParam(resolvedSearch.next);

  const existingUser = await getServerSession();
  if (existingUser) {
    redirect(sanitizeNextPath(rawNext, `/${locale}/account`));
  }

  const dictionary = getAuthDictionary(locale);

  return (
    <AuthShell
      locale={locale}
      title={dictionary.register.title}
      subtitle={dictionary.register.subtitle}
      backLabel={dictionary.common.backToHome}
      heroImageSrc={PAGE_HERO_IMAGES.trails}
    >
      <RegisterForm
        locale={locale}
        dictionary={{
          common: dictionary.common,
          register: dictionary.register,
        }}
        nextPath={rawNext}
      />
    </AuthShell>
  );
}
