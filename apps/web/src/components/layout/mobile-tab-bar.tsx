'use client';

import { Calendar, Home, PlusCircle, Search, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { ContentLocale } from '@/lib/i18n/config';
import type { ShellDictionary } from '@/lib/i18n/get-dictionary';
import { cn } from '@/lib/utils/cn';

export interface MobileTabBarProps {
  locale: ContentLocale;
  dictionary: ShellDictionary;
}

export function MobileTabBar({ locale, dictionary }: Readonly<MobileTabBarProps>): ReactNode {
  const pathname = usePathname();
  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
  const isAccount =
    pathname.startsWith(`/${locale}/account`) || pathname.startsWith(`/${locale}/auth`);

  const tabs = [
    {
      key: 'home',
      label: dictionary.mobileTabs.home,
      href: `/${locale}`,
      icon: Home,
      active: isHome,
      highlighted: false,
    },
    {
      key: 'search',
      label: dictionary.mobileTabs.search,
      href: `/${locale}#showcase`,
      icon: Search,
      active: false,
      highlighted: false,
    },
    {
      key: 'post',
      label: dictionary.mobileTabs.post,
      href: `/${locale}#showcase`,
      icon: PlusCircle,
      active: false,
      highlighted: true,
    },
    {
      key: 'events',
      label: dictionary.mobileTabs.events,
      href: `/${locale}#conditions`,
      icon: Calendar,
      active: false,
      highlighted: false,
    },
    {
      key: 'account',
      label: dictionary.mobileTabs.account,
      href: `/${locale}/account`,
      icon: User,
      active: isAccount,
      highlighted: false,
    },
  ] as const;

  return (
    <nav
      aria-label={dictionary.mobileTabs.label}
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
