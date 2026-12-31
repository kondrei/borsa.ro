import { notFound, redirect } from 'next/navigation';
import { ADMIN_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AdminDashboardPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function AdminDashboardPage({
  params,
}: Readonly<AdminDashboardPageProps>): Promise<never> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, ADMIN_DASHBOARD_ROLES, `/${locale}/dashboard/admin`);
  redirect(`/${locale}/dashboard/admin/users`);
}
