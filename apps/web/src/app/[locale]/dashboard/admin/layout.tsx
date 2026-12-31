import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ADMIN_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface AdminLayoutProps {
  readonly params: Promise<{ locale: string }>;
  readonly children: ReactNode;
}

export default async function AdminLayout({
  params,
  children,
}: Readonly<AdminLayoutProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, ADMIN_DASHBOARD_ROLES, `/${locale}/dashboard/admin`);
  const { admin } = getDashboardDictionary(locale);

  const tabs = [
    { href: `/${locale}/dashboard/admin/users`, label: admin.usersTab },
    { href: `/${locale}/dashboard/admin/conditions`, label: admin.conditionsTab },
    { href: `/${locale}/dashboard/admin/audit`, label: admin.auditTab },
  ] as const;

  return (
    <div className="space-y-5">
      <nav
        aria-label={admin.subNavAriaLabel}
        className="flex flex-wrap gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-2 backdrop-blur-md"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-secondary transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
