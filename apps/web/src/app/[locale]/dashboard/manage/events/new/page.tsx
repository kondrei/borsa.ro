import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManageEventForm } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageNewEventPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage/events/new`);
  const { eventForm } = getManageDictionary(locale);
  const { media } = getDashboardDictionary(locale);

  return <ManageEventForm locale={locale} mode="create" labels={eventForm} mediaLabels={media} />;
}
