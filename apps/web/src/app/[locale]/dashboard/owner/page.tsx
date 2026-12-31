import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { OwnerListingsPanel } from '@/components/features/dashboard';
import { OWNER_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface OwnerDashboardPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function OwnerDashboardPage({
  params,
}: Readonly<OwnerDashboardPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, OWNER_DASHBOARD_ROLES, `/${locale}/dashboard/owner`);
  const { owner } = getDashboardDictionary(locale);

  return <OwnerListingsPanel locale={locale} labels={owner} />;
}
