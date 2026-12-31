'use client';

import { Calendar, Home, PlusCircle, Search, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { ContentLocale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';

export interface MobileTabBarLabels {
  readonly home: string;
  readonly search: string;
  readonly post: string;
  readonly events: string;
  readonly account: string;
  readonly navLabel: string;
}

export interface MobileTabBarProps {
  locale: ContentLocale;
  labels: MobileTabBarLabels;
}

export function MobileTabBar({ locale, labels }: Readonly<MobileTabBarProps>): ReactNode {
  const pathname = usePathname();
  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
  const isSearch = pathname.startsWith(`/${locale}/cautare`);
  const isNewPost = pathname.startsWith(`/${locale}/comunitate/nou`);
  const isAccount =
    pathname.startsWith(`/${locale}/account`) || pathname.startsWith(`/${locale}/auth`);
  const isEvents = pathname.startsWith(`/${locale}/evenimente`);

  const tabs = [
    {
      key: 'home',
      label: labels.home,
      href: `/${locale}`,
      icon: Home,
      active: isHome,
      highlighted: false,
    },
    {
      key: 'search',
      label: labels.search,
      href: `/${locale}/cautare`,
      icon: Search,
      active: isSearch,
      highlighted: false,
    },
    {
      key: 'post',
      label: labels.post,
      href: `/${locale}/comunitate/nou`,
      icon: PlusCircle,
      active: isNewPost,
      highlighted: true,
    },
    {
      key: 'events',
      label: labels.events,
      href: `/${locale}/evenimente`,
      icon: Calendar,
      active: isEvents,
      highlighted: false,
    },
    {
      key: 'account',
      label: labels.account,
      href: `/${locale}/account`,
      icon: User,
      active: isAccount,
      highlighted: false,
    },
  ] as const;

  return (
    <nav
      aria-label={labels.navLabel}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[rgba(15,23,42,0.78)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="grid grid-cols-5 items-center px-1 py-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={tab.active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
                  tab.highlighted
                    ? 'text-[var(--accent-alpine)]'
                    : tab.active
                      ? 'text-primary'
                      : 'text-muted hover:text-secondary',
                )}
              >
                <Icon
                  className={cn('h-5 w-5', tab.highlighted ? 'stroke-[2.25]' : 'stroke-[1.75]')}
                  aria-hidden="true"
                />
                <span className="truncate">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
