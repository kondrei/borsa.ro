import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManageArticleForm } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageNewArticlePage({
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
    `/${locale}/dashboard/manage/articles/new`,
  );
  const { articleForm } = getManageDictionary(locale);
  const { media } = getDashboardDictionary(locale);

  return (
    <ManageArticleForm locale={locale} mode="create" labels={articleForm} mediaLabels={media} />
  );
}
