import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { ManageEventsPanel } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageEventsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage/events`);
  const { eventsList } = getManageDictionary(locale);

  return (
    <Suspense fallback={<p className="text-sm text-secondary">{eventsList.loading}</p>}>
      <ManageEventsPanel locale={locale} labels={eventsList} />
    </Suspense>
  );
}
