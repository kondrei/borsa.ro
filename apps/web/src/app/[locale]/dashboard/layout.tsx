import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/features/dashboard';
import { requireAuth } from '@/lib/auth/server-session';
import { isBillingEnabled } from '@/lib/config';
import { getAuthDictionary, getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface DashboardLayoutProps {
  readonly params: Promise<{ locale: string }>;
  readonly children: ReactNode;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isSupportedLocale(locale) ? locale : 'ro';
  const dict = getDashboardDictionary(resolvedLocale);
  return {
    title: dict.shell.portalEyebrow,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function DashboardLayout({
  params,
  children,
}: Readonly<DashboardLayoutProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireAuth(locale, `/${locale}/dashboard`);
  const dashboardDict = getDashboardDictionary(locale);
  const authDict = getAuthDictionary(locale);
  const billingEnabled = isBillingEnabled();

  return (
    <DashboardShell
      locale={locale}
      user={user}
      roleLabel={authDict.roles[user.role]}
      labels={dashboardDict.shell}
      billingEnabled={billingEnabled}
    >
      {children}
    </DashboardShell>
  );
}
