import { IdParamSchema } from '@borsa/shared';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManageBusinessForm } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageEditBusinessPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<ReactNode> {
  const { locale, id: rawId } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const parsedId = IdParamSchema.safeParse({ id: rawId });
  if (!parsedId.success) {
    notFound();
  }

  const user = await requireRoles(
    locale,
    MODERATION_DASHBOARD_ROLES,
    `/${locale}/dashboard/manage/businesses/${parsedId.data.id}`,
  );
  const { businessForm } = getManageDictionary(locale);
  const { media, openingHours } = getDashboardDictionary(locale);

  return (
    <ManageBusinessForm
      locale={locale}
      mode="edit"
      businessId={parsedId.data.id}
      currentUserRole={user.role}
      labels={businessForm}
      openingHoursLabels={openingHours}
      mediaLabels={media}
    />
  );
}
