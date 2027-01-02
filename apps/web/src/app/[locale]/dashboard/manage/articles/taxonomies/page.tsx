import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManageTaxonomiesPanel } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageTaxonomiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(
    locale,
    MODERATION_DASHBOARD_ROLES,
    `/${locale}/dashboard/manage/articles/taxonomies`,
  );
  const { taxonomies } = getManageDictionary(locale);

  return <ManageTaxonomiesPanel locale={locale} labels={taxonomies} />;
}
