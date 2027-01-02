import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManageBusinessForm } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageNewBusinessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const user = await requireRoles(
    locale,
    MODERATION_DASHBOARD_ROLES,
    `/${locale}/dashboard/manage/businesses/new`,
  );
  const { businessForm } = getManageDictionary(locale);
  const { media, openingHours } = getDashboardDictionary(locale);

  return (
    <ManageBusinessForm
      locale={locale}
      mode="create"
      currentUserRole={user.role}
      labels={businessForm}
      openingHoursLabels={openingHours}
      mediaLabels={media}
    />
  );
}
