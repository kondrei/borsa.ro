import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ModerationPostsPanel } from '@/components/features/dashboard';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface ModerationPostsPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function ModerationPostsPage({
  params,
}: Readonly<ModerationPostsPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/moderation`);
  const { moderation } = getDashboardDictionary(locale);

  return (
    <ModerationPostsPanel
      locale={locale}
      labels={moderation.posts}
      genericError={moderation.genericError}
      requestIdLabel={moderation.requestIdLabel}
    />
  );
}
