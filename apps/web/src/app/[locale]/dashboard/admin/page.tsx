import { USER_ROLE } from '@borsa/shared';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { RoleDashboardScaffold } from '@/components/features/dashboard/role-dashboard-scaffold';
import { PAGE_HERO_IMAGES } from '@/components/layout';
import { requireRoles } from '@/lib/auth/server-session';
import { getAuthDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AdminDashboardPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminDashboardPage({
  params,
}: Readonly<AdminDashboardPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireRoles(locale, [USER_ROLE.ADMIN], `/${locale}/dashboard/admin`);
  const dictionary = getAuthDictionary(locale);

  return (
    <RoleDashboardScaffold
      locale={locale}
      dictionary={dictionary}
      user={user}
      title={dictionary.dashboardScaffold.adminTitle}
      heroImageSrc={PAGE_HERO_IMAGES.slopes}
    />
  );
}
