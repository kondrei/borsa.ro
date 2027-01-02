import { IdParamSchema } from '@borsa/shared';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManagePlaceForm } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function ManageEditPlacePage({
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

  await requireRoles(
    locale,
    MODERATION_DASHBOARD_ROLES,
    `/${locale}/dashboard/manage/places/${parsedId.data.id}`,
  );
  const { placeForm } = getManageDictionary(locale);
  const { media } = getDashboardDictionary(locale);

  return (
    <ManagePlaceForm
      locale={locale}
      mode="edit"
      placeId={parsedId.data.id}
      labels={placeForm}
      mediaLabels={media}
    />
  );
}
