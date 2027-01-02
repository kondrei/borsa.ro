import { notFound, redirect } from 'next/navigation';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<never> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage`);
  redirect(`/${locale}/dashboard/manage/businesses`);
}
