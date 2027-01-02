import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManagePlaceForm } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageNewPlacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage/places/new`);
  const { placeForm } = getManageDictionary(locale);
  const { media } = getDashboardDictionary(locale);

  return <ManagePlaceForm locale={locale} mode="create" labels={placeForm} mediaLabels={media} />;
}
