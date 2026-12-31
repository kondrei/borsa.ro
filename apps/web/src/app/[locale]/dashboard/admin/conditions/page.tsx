import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminConditionsPanel } from '@/components/features/dashboard';
import { getConditionsOverview } from '@/lib/api';
import { ADMIN_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AdminConditionsPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function AdminConditionsPage({
  params,
}: Readonly<AdminConditionsPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, ADMIN_DASHBOARD_ROLES, `/${locale}/dashboard/admin/conditions`);
  const [{ admin }, overviewResult] = await Promise.all([
    Promise.resolve(getDashboardDictionary(locale)),
    getConditionsOverview({ noStore: true }),
  ]);

  return (
    <AdminConditionsPanel
      locale={locale}
      initialItems={overviewResult.ok ? overviewResult.data.items : []}
      labels={admin.conditions}
      genericError={admin.genericError}
      requestIdLabel={admin.requestIdLabel}
    />
  );
}
