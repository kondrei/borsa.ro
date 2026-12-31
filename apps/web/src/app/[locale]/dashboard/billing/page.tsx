import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { BillingStubPanel } from '@/components/features/dashboard';
import { requireAuth } from '@/lib/auth/server-session';
import { isBillingEnabled } from '@/lib/config';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface BillingDashboardPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function BillingDashboardPage({
  params,
}: Readonly<BillingDashboardPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || !isBillingEnabled()) {
    notFound();
  }

  await requireAuth(locale, `/${locale}/dashboard/billing`);
  const { billing } = getDashboardDictionary(locale);

  return <BillingStubPanel locale={locale} labels={billing} />;
}
