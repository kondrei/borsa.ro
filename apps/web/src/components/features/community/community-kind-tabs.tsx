'use client';

import { COMMUNITY_POST_KINDS, type CommunityPostKind } from '@borsa/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buildCommunityBoardHref } from '@/lib/community/query-params';
import type { ContentLocale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';

export interface CommunityKindTabsLabels {
  readonly all: string;
  readonly filterAriaLabel: string;
  readonly kinds: Readonly<Record<CommunityPostKind, string>>;
}

export interface CommunityKindTabsProps {
  readonly locale: ContentLocale;
  readonly activeKind?: CommunityPostKind | undefined;
  readonly labels: CommunityKindTabsLabels;
}

export function CommunityKindTabs({
  locale,
  activeKind,
  labels,
}: Readonly<CommunityKindTabsProps>): ReactNode {
  const tabs: readonly {
    readonly key: CommunityPostKind | 'all';
    readonly label: string;
    readonly href: string;
  }[] = [
    { key: 'all', label: labels.all, href: buildCommunityBoardHref(locale, {}) },
    ...COMMUNITY_POST_KINDS.map((kind) => ({
      key: kind,
      label: labels.kinds[kind],
      href: buildCommunityBoardHref(locale, { kind }),
    })),
  ];

  return (
    <nav aria-label={labels.filterAriaLabel} className="flex flex-wrap items-center gap-2">
      {tabs.map((tab) => {
        const isActive = tab.key === 'all' ? activeKind === undefined : activeKind === tab.key;
        const isMemorialTab = tab.key === 'memorial';

        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex items-center rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
              isActive
                ? isMemorialTab
                  ? 'border-slate-400/35 bg-[var(--memorial-surface)] text-slate-100'
                  : 'border-sky-400/45 bg-sky-400/15 text-primary'
                : 'border-[var(--glass-border)] bg-[var(--glass-bg)] text-secondary hover:bg-white/10 hover:text-primary',
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
