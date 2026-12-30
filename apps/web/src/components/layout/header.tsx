import { Search } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClassName } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import type { ContentLocale } from '@/lib/i18n/config';
import type { ShellDictionary } from '@/lib/i18n/get-dictionary';
import { HeaderAuthControl } from './header-auth-control';
import { LocaleSwitcher } from './locale-switcher';
import { MobileNavDrawer, type MobileNavItem } from './mobile-nav-drawer';

export interface HeaderProps {
  locale: ContentLocale;
  dictionary: ShellDictionary;
}

export function Header({ locale, dictionary }: Readonly<HeaderProps>): ReactNode {
  const navItems: readonly MobileNavItem[] = [
    { id: 'conditions', label: dictionary.nav.conditions, href: `/${locale}/conditii` },
    { id: 'guides', label: dictionary.nav.guides, href: `/${locale}/ghid` },
    { id: 'directory', label: dictionary.nav.directory, href: `/${locale}#showcase` },
    { id: 'community', label: dictionary.nav.community, href: `/${locale}#showcase` },
    { id: 'events', label: dictionary.nav.events, href: `/${locale}#showcase` },
  ];

  const drawerLabels = {
    brandName: dictionary.brand.name,
    primaryNavigation: dictionary.nav.primaryNavigation,
    openMenu: dictionary.nav.openMenu,
    closeMenu: dictionary.nav.closeMenu,
    localeSwitcherLabel: dictionary.localeSwitcher.label,
    localeNames: dictionary.localeSwitcher.names,
    signIn: dictionary.nav.signIn,
    addListingCta: dictionary.nav.addListingCta,
  } as const;

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[var(--bg-canvas)]/70 backdrop-blur-md">
      <Container className="flex h-full items-center justify-between gap-3">
        {/* Left group: Brand + Desktop nav links */}
        <div className="flex items-center gap-6 xl:gap-8">
          <Link
            href={`/${locale}`}
            className="inline-flex shrink-0 items-center rounded-lg py-1 font-display text-sm sm:text-base font-bold tracking-[0.06em] text-primary transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            {dictionary.brand.name}
          </Link>

          <nav
            aria-label={dictionary.nav.primaryNavigation}
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {navItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-secondary transition-colors hover:bg-white/8 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Single responsive search + right controls across mobile, tablet, and desktop */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-2.5 lg:flex-none">
          {/* Single responsive search control: icon on mobile, centered glass pill on tablet, inline glass pill on desktop */}
          <Link
            href={`/${locale}#showcase`}
            role="search"
            aria-label={dictionary.nav.searchPlaceholder}
            className="order-1 inline-flex h-9 w-9 items-center justify-center rounded-xl text-secondary transition-colors hover:bg-white/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] md:alpine-glass md:mx-auto md:w-full md:max-w-xs md:flex-1 md:justify-start md:gap-2 md:px-3 md:text-xs md:text-muted lg:mx-0 lg:w-36 lg:flex-none xl:w-44"
          >
            <Search
              className="h-4 w-4 md:h-3.5 md:w-3.5 shrink-0 md:text-muted"
              aria-hidden="true"
            />
            <span className="hidden md:inline truncate">{dictionary.nav.searchPlaceholder}</span>
          </Link>

          {/* Single frosted "+ Adaugă" / "+ Adaugă Anunț" CTA (after drawer on tablet, before auth on desktop) */}
          <Link
            href={`/${locale}#showcase`}
            className={buttonClassName(
              'glass',
              'sm',
              'order-3 lg:order-2 hidden md:inline-flex whitespace-nowrap rounded-xl text-primary',
            )}
          >
            <span className="lg:hidden">{dictionary.nav.addShortCta}</span>
            <span className="hidden lg:inline">{dictionary.nav.addListingCta}</span>
          </Link>

          {/* Desktop account / sign-in trigger */}
          <HeaderAuthControl
            locale={locale}
            signInLabel={dictionary.nav.signIn}
            accountLabel={dictionary.nav.account}
            className="order-3 hidden lg:inline-flex"
          />

          {/* Desktop pipe-separated RO | EN | IT switcher */}
          <LocaleSwitcher
            currentLocale={locale}
            ariaLabel={dictionary.localeSwitcher.label}
            localeNames={dictionary.localeSwitcher.names}
            className="order-4 hidden lg:inline-flex ml-1"
          />

          {/* Hamburger drawer trigger (mobile & tablet — placed before "+ Adaugă" on tablet) */}
          <div className="order-2 lg:hidden">
            <MobileNavDrawer locale={locale} labels={drawerLabels} items={navItems} />
          </div>
        </div>
      </Container>
    </header>
  );
}
