import { notFound, redirect } from 'next/navigation';
import { isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface LegacyModeratorDashboardPageProps {
  readonly params: Promise<{ locale: string }>;
}

export default async function LegacyModeratorDashboardPage({
  params,
}: Readonly<LegacyModeratorDashboardPageProps>): Promise<never> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  redirect(`/${locale}/dashboard/moderation`);
}
