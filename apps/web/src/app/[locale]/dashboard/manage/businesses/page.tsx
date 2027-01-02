import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { ManageBusinessesPanel } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageBusinessesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage/businesses`);
  const { businessesList } = getManageDictionary(locale);

  return (
    <Suspense fallback={<p className="text-sm text-secondary">{businessesList.loading}</p>}>
      <ManageBusinessesPanel locale={locale} labels={businessesList} />
    </Suspense>
  );
}
