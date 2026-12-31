import { IdParamSchema } from '@borsa/shared';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { OwnerListingEditor } from '@/components/features/dashboard';
import { OWNER_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface OwnerListingEditorPageProps {
  readonly params: Promise<{ locale: string; id: string }>;
}

export default async function OwnerListingEditorPage({
  params,
}: Readonly<OwnerListingEditorPageProps>): Promise<ReactNode> {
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
    OWNER_DASHBOARD_ROLES,
    `/${locale}/dashboard/owner/${parsedId.data.id}`,
  );
  const { ownerEditor, openingHours, media } = getDashboardDictionary(locale);

  return (
    <OwnerListingEditor
      locale={locale}
      listingId={parsedId.data.id}
      labels={ownerEditor}
      openingHoursLabels={openingHours}
      mediaLabels={media}
    />
  );
}
