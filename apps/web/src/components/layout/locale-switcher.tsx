'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, type ReactNode } from 'react';
import {
  CONTENT_LOCALES,
  LOCALE_AUTO_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  isSupportedLocale,
  type ContentLocale,
} from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';

const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function persistLocalePreference(locale: ContentLocale): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
  document.cookie = `${LOCALE_AUTO_COOKIE_NAME}=; path=/; max-age=0; samesite=lax`;
}

export type LocaleSwitcherVariant = 'inline' | 'pill';

export interface LocaleSwitcherProps {
  currentLocale: ContentLocale;
  ariaLabel: string;
  localeNames: Readonly<Record<ContentLocale, string>>;
  variant?: LocaleSwitcherVariant | undefined;
  className?: string | undefined;
}

export function buildLocalePath(pathname: string | null, targetLocale: ContentLocale): string {
  if (!pathname || pathname === '/') {
    return `/${targetLocale}`;
  }

  const segments = pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && isSupportedLocale(firstSegment)) {
    const rest = segments.slice(1).join('/');
    return rest.length > 0 ? `/${targetLocale}/${rest}` : `/${targetLocale}`;
  }

  return `/${targetLocale}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

export function LocaleSwitcher({
  currentLocale,
  ariaLabel,
  localeNames,
  variant = 'inline',
  className,
}: Readonly<LocaleSwitcherProps>): ReactNode {
  const pathname = usePathname();

  if (variant === 'pill') {
    return (
      <nav
        aria-label={ariaLabel}
        className={cn(
          'inline-flex items-center rounded-xl border border-white/12 bg-slate-950/60 p-0.5 backdrop-blur-md',
          className,
        )}
      >
        {CONTENT_LOCALES.map((locale) => {
          const isActive = locale === currentLocale;
          const href = buildLocalePath(pathname, locale);

          return (
            <Link
              key={locale}
              href={href}
              hrefLang={locale}
              onClick={() => persistLocalePreference(locale)}
              aria-label={localeNames[locale]}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'rounded-lg px-2 py-1 text-xs font-semibold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
                isActive
                  ? 'bg-[var(--accent-alpine)]/20 text-[var(--accent-alpine)]'
                  : 'text-muted hover:text-primary',
              )}
            >
              {locale}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label={ariaLabel} className={cn('inline-flex items-center gap-1', className)}>
      {CONTENT_LOCALES.map((locale, index) => {
        const isActive = locale === currentLocale;
        const href = buildLocalePath(pathname, locale);

        return (
          <Fragment key={locale}>
            {index > 0 ? (
              <span aria-hidden="true" className="text-[11px] text-white/25 select-none">
                |
              </span>
            ) : null}
            <Link
              href={href}
              hrefLang={locale}
              onClick={() => persistLocalePreference(locale)}
              aria-label={localeNames[locale]}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'rounded-md px-1 py-0.5 text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]',
                isActive
                  ? 'font-semibold text-primary'
                  : 'font-medium text-muted hover:text-primary',
              )}
            >
              {locale}
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
