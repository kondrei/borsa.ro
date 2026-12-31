import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { AdminUsersPanel } from '@/components/features/dashboard';
import { ADMIN_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AdminUsersPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function AdminUsersPage({
  params,
}: Readonly<AdminUsersPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const adminUser = await requireRoles(
    locale,
    ADMIN_DASHBOARD_ROLES,
    `/${locale}/dashboard/admin/users`,
  );
  const { admin } = getDashboardDictionary(locale);

  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-8 text-center text-sm text-muted">
          {admin.users.loading}
        </div>
      }
    >
      <AdminUsersPanel
        locale={locale}
        currentAdminId={adminUser.id}
        labels={admin.users}
        genericError={admin.genericError}
        requestIdLabel={admin.requestIdLabel}
      />
    </Suspense>
  );
}
