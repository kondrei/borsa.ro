import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/features/auth/auth-shell';
import { LoginForm } from '@/components/features/auth/login-form';
import { isAuthNoticeCode, sanitizeNextPath } from '@/lib/auth/redirect';
import { getOAuthProviderStatuses, getServerSession } from '@/lib/auth/server-session';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface LoginPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[]; notice?: string | string[] }>;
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
    title: dictionary.login.title,
    description: dictionary.login.subtitle,
  };
}

export default async function LoginPage({
  params,
  searchParams,
}: Readonly<LoginPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const resolvedSearch = await searchParams;
  const rawNext = readSingleParam(resolvedSearch.next);
  const rawNotice = readSingleParam(resolvedSearch.notice);
  const notice = isAuthNoticeCode(rawNotice) ? rawNotice : undefined;

  const existingUser = await getServerSession();
  if (existingUser) {
    redirect(sanitizeNextPath(rawNext, `/${locale}/account`));
  }

  const [dictionary, oauthStatuses] = await Promise.all([
    Promise.resolve(getAuthDictionary(locale)),
    getOAuthProviderStatuses(),
  ]);

  return (
    <AuthShell
      locale={locale}
      title={dictionary.login.title}
      subtitle={dictionary.login.subtitle}
      backLabel={dictionary.common.backToHome}
    >
      <LoginForm
        locale={locale}
        dictionary={{
          common: dictionary.common,
          notices: dictionary.notices,
          login: dictionary.login,
        }}
        nextPath={rawNext}
        notice={notice}
        oauthStatuses={oauthStatuses}
      />
    </AuthShell>
  );
}
