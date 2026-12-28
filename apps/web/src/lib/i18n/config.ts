import {
  CONTENT_LOCALES,
  ContentLocaleSchema,
  DEFAULT_CONTENT_LOCALE,
  type ContentLocale,
} from '@borsa/shared';

export { CONTENT_LOCALES, ContentLocaleSchema, DEFAULT_CONTENT_LOCALE, type ContentLocale };

export const LOCALE_COOKIE_NAME = 'borsa_locale';
export const LOCALE_AUTO_COOKIE_NAME = 'borsa_locale_auto';
export const FALLBACK_VISITOR_LOCALE: ContentLocale = 'en';

export const GEO_COUNTRY_HEADERS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'cloudfront-viewer-country',
  'x-country-code',
  'x-geo-country',
] as const;

const REGIONAL_LOCALES: ReadonlySet<ContentLocale> = new Set<ContentLocale>(['ro', 'it']);

const COUNTRY_TO_LOCALE: Readonly<Record<string, ContentLocale>> = {
  RO: 'ro',
  IT: 'it',
};

const TIMEZONE_TO_LOCALE: Readonly<Record<string, ContentLocale>> = {
  'Europe/Bucharest': 'ro',
  'Europe/Rome': 'it',
  'Europe/San_Marino': 'it',
  'Europe/Vatican': 'it',
};

const IGNORED_COUNTRY_CODES: ReadonlySet<string> = new Set(['XX', 'T1', 'UNKNOWN']);

export function isSupportedLocale(value: string): value is ContentLocale {
  return ContentLocaleSchema.safeParse(value).success;
}

export function resolveLocale(value: string | null | undefined): ContentLocale {
  if (!value) {
    return DEFAULT_CONTENT_LOCALE;
  }
  const normalized = value.trim().toLowerCase();
  const parsed = ContentLocaleSchema.safeParse(normalized);
  return parsed.success ? parsed.data : DEFAULT_CONTENT_LOCALE;
}

export function resolveLocaleFromCountry(
  countryCode: string | null | undefined,
): ContentLocale | null {
  if (!countryCode) {
    return null;
  }
  const normalized = countryCode.trim().toUpperCase();
  if (normalized.length === 0 || IGNORED_COUNTRY_CODES.has(normalized)) {
    return null;
  }
  return COUNTRY_TO_LOCALE[normalized] ?? null;
}

export function resolveLocaleFromTimezone(
  timeZone: string | null | undefined,
): ContentLocale | null {
  if (!timeZone) {
    return null;
  }
  return TIMEZONE_TO_LOCALE[timeZone.trim()] ?? null;
}

export function extractCountryFromHeaders(headers: Pick<Headers, 'get'>): string | null {
  for (const headerName of GEO_COUNTRY_HEADERS) {
    const raw = headers.get(headerName);
    if (!raw) {
      continue;
    }
    const normalized = raw.trim().toUpperCase();
    if (normalized.length === 2 && !IGNORED_COUNTRY_CODES.has(normalized)) {
      return normalized;
    }
  }
  return null;
}

interface AcceptLanguageCandidate {
  tag: string;
  quality: number;
}

function parseAcceptLanguage(acceptLanguage: string): AcceptLanguageCandidate[] {
  return acceptLanguage
    .split(',')
    .map((entry) => {
      const [rawTag, ...params] = entry.trim().split(';');
      const tag = (rawTag ?? '').trim().toLowerCase();
      let quality = 1;
      for (const param of params) {
        const [key, val] = param.trim().split('=');
        if (key === 'q' && val !== undefined) {
          const parsedQ = Number.parseFloat(val);
          if (!Number.isNaN(parsedQ)) {
            quality = parsedQ;
          }
        }
      }
      return { tag, quality };
    })
    .filter((candidate) => candidate.tag.length > 0 && candidate.quality > 0)
    .sort((a, b) => b.quality - a.quality);
}

export function negotiateLocaleFromHeader(
  acceptLanguage: string | null | undefined,
  countryCode?: string | null,
): ContentLocale {
  const candidates = acceptLanguage ? parseAcceptLanguage(acceptLanguage) : [];

  for (const candidate of candidates) {
    const baseTag = candidate.tag.split('-')[0];
    if (baseTag && isSupportedLocale(baseTag) && REGIONAL_LOCALES.has(baseTag)) {
      return baseTag;
    }
  }

  const countryLocale = resolveLocaleFromCountry(countryCode);
  if (countryLocale) {
    return countryLocale;
  }

  for (const candidate of candidates) {
    const parts = candidate.tag.split('-');
    for (const part of parts.slice(1)) {
      if (part.length === 2) {
        const regionLocale = resolveLocaleFromCountry(part);
        if (regionLocale) {
          return regionLocale;
        }
      }
    }
  }

  return FALLBACK_VISITOR_LOCALE;
}

export interface NegotiateVisitorLocaleInput {
  cookieLocale?: string | null | undefined;
  acceptLanguage?: string | null | undefined;
  countryCode?: string | null | undefined;
}

export interface NegotiateVisitorLocaleResult {
  locale: ContentLocale;
  needsClientGeoFallback: boolean;
}

export function negotiateVisitorLocale({
  cookieLocale,
  acceptLanguage,
  countryCode,
}: NegotiateVisitorLocaleInput): NegotiateVisitorLocaleResult {
  if (cookieLocale) {
    const normalized = cookieLocale.trim().toLowerCase();
    if (isSupportedLocale(normalized)) {
      return { locale: normalized, needsClientGeoFallback: false };
    }
  }

  const locale = negotiateLocaleFromHeader(acceptLanguage, countryCode);
  const needsClientGeoFallback = !countryCode && locale === FALLBACK_VISITOR_LOCALE;

  return { locale, needsClientGeoFallback };
}
