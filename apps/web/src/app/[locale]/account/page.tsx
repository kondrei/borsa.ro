import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AccountDashboard } from '@/components/features/account/account-dashboard';
import { getOAuthProviderStatuses, requireAuth } from '@/lib/auth/server-session';
import { isBillingEnabled } from '@/lib/config';
import {
  getAuthDictionary,
  getCommunityDictionary,
  getDashboardDictionary,
  isSupportedLocale,
} from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AccountPageProps {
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
    title: dictionary.account.title,
    description: dictionary.account.subtitle,
  };
}

export default async function AccountPage({
  params,
}: Readonly<AccountPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAuth(locale, `/${locale}/account`);
  const [dictionary, oauthStatuses] = await Promise.all([
    Promise.resolve(getAuthDictionary(locale)),
    getOAuthProviderStatuses(),
  ]);

  const communityDictionary = getCommunityDictionary(locale);
  const dashboardDictionary = getDashboardDictionary(locale);

  return (
    <AccountDashboard
      locale={locale}
      dictionary={{
        common: dictionary.common,
        roles: dictionary.roles,
        statuses: dictionary.statuses,
        account: dictionary.account,
        register: { passwordHint: dictionary.register.passwordHint },
      }}
      initialUser={user}
      oauthStatuses={oauthStatuses}
      myPostsLabel={communityDictionary.myPosts.title}
      billingEnabled={isBillingEnabled()}
      billingDashboardLabel={dashboardDictionary.shell.billingNav}
    />
  );
}
