import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ModerationClaimsPanel } from '@/components/features/dashboard';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface ModerationClaimsPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function ModerationClaimsPage({
  params,
}: Readonly<ModerationClaimsPageProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/moderation/claims`);
  const { moderation } = getDashboardDictionary(locale);

  return (
    <ModerationClaimsPanel
      locale={locale}
      labels={moderation.claims}
      genericError={moderation.genericError}
      requestIdLabel={moderation.requestIdLabel}
    />
  );
}
