import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ManageSubnav } from '@/components/features/manage';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getManageDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface ManageLayoutProps {
  readonly params: Promise<{ locale: string }>;
  readonly children: ReactNode;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isSupportedLocale(locale) ? locale : 'ro';
  const dict = getManageDictionary(resolvedLocale);
  return {
    title: dict.businessesList.title,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ManageLayout({
  params,
  children,
}: Readonly<ManageLayoutProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/manage`);
  const dict = getManageDictionary(locale);

  return (
    <div className="space-y-5">
      <ManageSubnav locale={locale} labels={dict.subnav} />
      {children}
    </div>
  );
}
