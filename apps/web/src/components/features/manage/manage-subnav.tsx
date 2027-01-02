'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { ContentLocale, ManageSubnavLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface ManageSubnavProps {
  readonly locale: ContentLocale;
  readonly labels: ManageSubnavLabels;
}

export function ManageSubnav({ locale, labels }: Readonly<ManageSubnavProps>): ReactNode {
  const pathname = usePathname() ?? '';

  const tabs = [
    {
      href: `/${locale}/dashboard/manage/businesses`,
      label: labels.businessesTab,
      isActive: pathname.startsWith(`/${locale}/dashboard/manage/businesses`),
    },
    {
      href: `/${locale}/dashboard/manage/places`,
      label: labels.placesTab,
      isActive: pathname.startsWith(`/${locale}/dashboard/manage/places`),
    },
    {
      href: `/${locale}/dashboard/manage/articles`,
      label: labels.articlesTab,
      isActive:
        pathname.startsWith(`/${locale}/dashboard/manage/articles`) &&
        !pathname.startsWith(`/${locale}/dashboard/manage/articles/taxonomies`),
    },
    {
      href: `/${locale}/dashboard/manage/articles/taxonomies`,
      label: labels.taxonomiesTab,
      isActive: pathname.startsWith(`/${locale}/dashboard/manage/articles/taxonomies`),
    },
    {
      href: `/${locale}/dashboard/manage/events`,
      label: labels.eventsTab,
      isActive: pathname.startsWith(`/${locale}/dashboard/manage/events`),
    },
  ] as const;

  return (
    <nav
      aria-label={labels.ariaLabel}
      className="flex flex-wrap gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/80 p-2 backdrop-blur-md"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.isActive ? 'page' : undefined}
          className={cn(
            'rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
            tab.isActive
              ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)]'
              : 'text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
