'use client';

import { Menu, User, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/components/features/auth/auth-provider';
import { buttonClassName } from '@/components/ui/button';
import type { ContentLocale } from '@/lib/i18n/config';
import type { ShellDictionary } from '@/lib/i18n/get-dictionary';
import { LocaleSwitcher } from './locale-switcher';

export interface MobileNavItem {
  id: string;
  label: string;
  href: string;
}

export interface MobileNavDrawerProps {
  locale: ContentLocale;
  dictionary: ShellDictionary;
  items: readonly MobileNavItem[];
}

export function MobileNavDrawer({
  locale,
  dictionary,
  items,
}: Readonly<MobileNavDrawerProps>): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const drawerContent =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <dialog
            open
            aria-modal="true"
            aria-label={dictionary.nav.primaryNavigation}
            className="fixed inset-0 z-[60] m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 lg:hidden"
          >
            <button
              type="button"
              aria-label={dictionary.nav.closeMenu}
              onClick={() => {
                setIsOpen(false);
              }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />

            <div
              id="borsa-mobile-drawer"
              className="fixed inset-y-0 right-0 z-10 flex h-dvh w-full max-w-xs flex-col overflow-y-auto border-l border-white/15 bg-[var(--bg-canvas)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl shadow-black/80"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="font-display text-base font-bold tracking-[0.14em] text-primary">
                  {dictionary.brand.name}
                </span>
                <button
                  type="button"
                  aria-label={dictionary.nav.closeMenu}
                  onClick={() => {
                    setIsOpen(false);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[var(--bg-surface)] text-primary hover:bg-[var(--bg-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label={dictionary.nav.primaryNavigation}
                className="mt-6 flex flex-col gap-1.5"
              >
                {items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      setIsOpen(false);
                    }}
                    className="rounded-xl px-3.5 py-3 text-base font-medium text-primary transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-auto space-y-4 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-secondary">
                    {dictionary.localeSwitcher.label}
                  </span>
                  <LocaleSwitcher
                    currentLocale={locale}
                    ariaLabel={dictionary.localeSwitcher.label}
                    localeNames={dictionary.localeSwitcher.names}
                    variant="pill"
                  />
                </div>

                <Link
                  href={user ? `/${locale}/account` : `/${locale}/auth/login`}
                  onClick={() => {
                    setIsOpen(false);
                  }}
                  className={buttonClassName('outline', 'md', 'w-full')}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  {user ? user.displayName : dictionary.nav.signIn}
                </Link>

                <Link
                  href={`/${locale}#showcase`}
                  onClick={() => {
                    setIsOpen(false);
                  }}
                  className={buttonClassName('primary', 'md', 'w-full')}
                >
                  {dictionary.nav.addListingCta}
                </Link>
              </div>
            </div>
          </dialog>,
          document.body,
        )
      : null;

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="borsa-mobile-drawer"
        aria-label={isOpen ? dictionary.nav.closeMenu : dictionary.nav.openMenu}
        onClick={() => {
          setIsOpen((prev) => !prev);
        }}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-primary transition-colors hover:bg-white/10 md:border md:border-white/12 md:bg-slate-900/50 md:hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)] cursor-pointer"
      >
        {isOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {drawerContent}
    </div>
  );
}
