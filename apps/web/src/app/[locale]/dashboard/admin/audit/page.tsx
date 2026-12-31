import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminAuditPanel } from '@/components/features/dashboard';
import { ADMIN_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AdminAuditPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function AdminAuditPage({
  params,
}: Readonly<AdminAuditPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, ADMIN_DASHBOARD_ROLES, `/${locale}/dashboard/admin/audit`);
  const { admin } = getDashboardDictionary(locale);

  return (
    <AdminAuditPanel
      locale={locale}
      labels={admin.audit}
      genericError={admin.genericError}
      requestIdLabel={admin.requestIdLabel}
    />
  );
}
