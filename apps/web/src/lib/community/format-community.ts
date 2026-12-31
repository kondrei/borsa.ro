import { COMMUNITY_POST_KIND, type CommunityPostDetailResponse } from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n/config';

const BUCHAREST_TIMEZONE = 'Europe/Bucharest';

export const DEFAULT_MONTHLY_SMALL_AD_LIMIT = 2;

function localeTagFor(locale: ContentLocale): string {
  if (locale === 'ro') {
    return 'ro-RO';
  }
  if (locale === 'it') {
    return 'it-IT';
  }
  return 'en-GB';
}

export function formatCommunityDateTime(iso: string | null, locale: ContentLocale): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(localeTagFor(locale), {
    timeZone: BUCHAREST_TIMEZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatCommunityDate(iso: string | null, locale: ContentLocale): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(localeTagFor(locale), {
    timeZone: BUCHAREST_TIMEZONE,
    dateStyle: 'medium',
  }).format(date);
}

export function formatPriceRon(priceRon: number, locale: ContentLocale): string {
  return `${new Intl.NumberFormat(localeTagFor(locale)).format(priceRon)} RON`;
}

function getBucharestYearMonth(date: Date): { readonly year: number; readonly month: number } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUCHAREST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const yearPart = parts.find((part) => part.type === 'year')?.value;
  const monthPart = parts.find((part) => part.type === 'month')?.value;
  return {
    year: Number(yearPart ?? date.getUTCFullYear()),
    month: Number(monthPart ?? date.getUTCMonth() + 1),
  };
}

/**
 * Counts how many `small_ad` posts in the owner's list were created in the current
 * `Europe/Bucharest` calendar month (matching backend `CommunityService` quota window).
 */
export function countSmallAdsInCurrentBucharestMonth(
  posts: readonly CommunityPostDetailResponse[],
  referenceDate: Date = new Date(),
): number {
  const current = getBucharestYearMonth(referenceDate);
  let count = 0;

  for (const post of posts) {
    if (post.kind !== COMMUNITY_POST_KIND.SMALL_AD) {
      continue;
    }
    const createdAt = new Date(post.createdAt);
    if (Number.isNaN(createdAt.getTime())) {
      continue;
    }
    const postMonth = getBucharestYearMonth(createdAt);
    if (postMonth.year === current.year && postMonth.month === current.month) {
      count += 1;
    }
  }

  return count;
}

/**
 * Splits plain-text UGC into non-empty paragraphs safely without any HTML parsing.
 */
export function splitSafeParagraphs(body: string): readonly string[] {
  return body
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}
