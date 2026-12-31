import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { MODERATION_DASHBOARD_ROLES } from '@/lib/auth/roles';
import { requireRoles } from '@/lib/auth/server-session';
import { getDashboardDictionary, isSupportedLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export interface ModerationLayoutProps {
  readonly params: Promise<{ locale: string }>;
  readonly children: ReactNode;
}

export default async function ModerationLayout({
  params,
  children,
}: Readonly<ModerationLayoutProps>): Promise<ReactNode> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  await requireRoles(locale, MODERATION_DASHBOARD_ROLES, `/${locale}/dashboard/moderation`);
  const { moderation } = getDashboardDictionary(locale);

  const tabs = [
    { href: `/${locale}/dashboard/moderation`, label: moderation.postsTab },
    { href: `/${locale}/dashboard/moderation/reports`, label: moderation.reportsTab },
    { href: `/${locale}/dashboard/moderation/claims`, label: moderation.claimsTab },
  ] as const;

  return (
    <div className="space-y-5">
      <nav
        aria-label={moderation.subNavAriaLabel}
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
