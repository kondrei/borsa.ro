import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { ManagePlacesPanel } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManagePlacesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage/places`);
  const { placesList } = getManageDictionary(locale);

  return (
    <Suspense fallback={<p className="text-sm text-secondary">{placesList.loading}</p>}>
      <ManagePlacesPanel locale={locale} labels={placesList} />
    </Suspense>
  );
}
