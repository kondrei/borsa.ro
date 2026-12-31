import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ModerationReportsPanel } from '@/components/features/dashboard';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface ModerationReportsPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function ModerationReportsPage({
  params,
}: Readonly<ModerationReportsPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/moderation/reports`);
  const { moderation } = getDashboardDictionary(locale);

  return (
    <ModerationReportsPanel
      locale={locale}
      labels={moderation.reports}
      genericError={moderation.genericError}
      requestIdLabel={moderation.requestIdLabel}
    />
  );
}
