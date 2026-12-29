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
    { id: 'conditions', label: dictionary.nav.conditions, href: `/${locale}#conditions` },
    { id: 'guides', label: dictionary.nav.guides, href: `/${locale}#showcase` },
    { id: 'directory', label: dictionary.nav.directory, href: `/${locale}#showcase` },
    { id: 'community', label: dictionary.nav.community, href: `/${locale}#showcase` },
    { id: 'events', label: dictionary.nav.events, href: `/${locale}#showcase` },
  ];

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

        {/* Tablet centered inline dark-glass search */}
        <div className="hidden md:flex lg:hidden flex-1 max-w-xs items-center mx-2">
          <div
            role="search"
            aria-label={dictionary.nav.searchPlaceholder}
            className="alpine-glass flex h-9 w-full items-center gap-2 rounded-xl px-3 text-xs text-muted"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
            <span className="truncate">{dictionary.nav.searchPlaceholder}</span>
          </div>
        </div>

        {/* Right controls across desktop / tablet / mobile */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Desktop dark-glass search */}
          <div
            role="search"
            aria-label={dictionary.nav.searchPlaceholder}
            className="alpine-glass hidden lg:flex h-9 w-36 xl:w-44 items-center gap-2 rounded-xl px-3 text-xs text-muted"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
            <span className="truncate">{dictionary.nav.searchPlaceholder}</span>
          </div>

          {/* Desktop frosted "+ Adaugă Anunț" button */}
          <Link
            href={`/${locale}#showcase`}
            className={buttonClassName(
              'glass',
              'sm',
              'hidden lg:inline-flex whitespace-nowrap rounded-xl text-primary',
            )}
          >
            {dictionary.nav.addListingCta}
          </Link>

          {/* Desktop account / sign-in trigger */}
          <HeaderAuthControl
            locale={locale}
            signInLabel={dictionary.nav.signIn}
            accountLabel={dictionary.nav.account}
            className="hidden lg:inline-flex"
          />

          {/* Desktop pipe-separated RO | EN | IT switcher */}
          <LocaleSwitcher
            currentLocale={locale}
            ariaLabel={dictionary.localeSwitcher.label}
            localeNames={dictionary.localeSwitcher.names}
            className="hidden lg:inline-flex ml-1"
          />

          {/* Mobile minimal search icon */}
          <Link
            href={`/${locale}#showcase`}
            aria-label={dictionary.nav.searchPlaceholder}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl text-secondary transition-colors hover:bg-white/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>

          {/* Hamburger drawer trigger (mobile & tablet — placed before "+ Adaugă" on tablet) */}
          <MobileNavDrawer locale={locale} dictionary={dictionary} items={navItems} />

          {/* Tablet frosted "+ Adaugă" pill */}
          <Link
            href={`/${locale}#showcase`}
            className={buttonClassName(
              'glass',
              'sm',
              'hidden md:inline-flex lg:hidden whitespace-nowrap rounded-xl text-primary',
            )}
          >
            {dictionary.nav.addShortCta}
          </Link>
        </div>
      </Container>
    </header>
  );
}
