'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import {
  FALLBACK_VISITOR_LOCALE,
  LOCALE_AUTO_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  resolveLocaleFromTimezone,
  type ContentLocale,
} from '@/lib/i18n/config';
import { buildLocalePath } from './locale-switcher';

export interface LocaleGeoDetectorProps {
  currentLocale: ContentLocale;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const prefix = `${name}=`;
  const entries = document.cookie.split(';');
  for (const entry of entries) {
    const trimmed = entry.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function clearCookie(name: string): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
}

export function LocaleGeoDetector({ currentLocale }: Readonly<LocaleGeoDetectorProps>): ReactNode {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (currentLocale !== FALLBACK_VISITOR_LOCALE) {
      return;
    }

    if (readCookie(LOCALE_AUTO_COOKIE_NAME) !== '1') {
      return;
    }

    clearCookie(LOCALE_AUTO_COOKIE_NAME);

    if (readCookie(LOCALE_COOKIE_NAME)) {
      return;
    }

    let timeZone: string | undefined;
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return;
    }

    const detectedLocale = resolveLocaleFromTimezone(timeZone);
    if (!detectedLocale || detectedLocale === currentLocale) {
      return;
    }

    const targetPath = buildLocalePath(pathname, detectedLocale);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.replace(`${targetPath}${search}`);
  }, [currentLocale, pathname, router]);

  return null;
}
