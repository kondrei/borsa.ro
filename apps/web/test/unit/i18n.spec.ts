import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTENT_LOCALE,
  extractCountryFromHeaders,
  getDictionary,
  negotiateLocaleFromHeader,
  negotiateVisitorLocale,
  resolveLocale,
  resolveLocaleFromCountry,
  resolveLocaleFromTimezone,
} from '@/lib/i18n';

describe('i18n locale resolution and dictionary fallback', () => {
  it('resolves supported locales and falls back to ro for unknown values', () => {
    expect(resolveLocale('ro')).toBe('ro');
    expect(resolveLocale('EN')).toBe('en');
    expect(resolveLocale('it')).toBe('it');
    expect(resolveLocale('fr')).toBe(DEFAULT_CONTENT_LOCALE);
    expect(resolveLocale(undefined)).toBe('ro');
  });

  it('maps Romania and Italy country codes to ro and it and returns null for others', () => {
    expect(resolveLocaleFromCountry('RO')).toBe('ro');
    expect(resolveLocaleFromCountry('ro')).toBe('ro');
    expect(resolveLocaleFromCountry('IT')).toBe('it');
    expect(resolveLocaleFromCountry('DE')).toBeNull();
    expect(resolveLocaleFromCountry('XX')).toBeNull();
    expect(resolveLocaleFromCountry(null)).toBeNull();
  });

  it('maps Romania and Italy timezones to ro and it and returns null for others', () => {
    expect(resolveLocaleFromTimezone('Europe/Bucharest')).toBe('ro');
    expect(resolveLocaleFromTimezone('Europe/Rome')).toBe('it');
    expect(resolveLocaleFromTimezone('Europe/London')).toBeNull();
    expect(resolveLocaleFromTimezone('America/New_York')).toBeNull();
    expect(resolveLocaleFromTimezone(undefined)).toBeNull();
  });

  it('extracts valid country codes from standard CDN/proxy geo headers', () => {
    expect(extractCountryFromHeaders(new Headers({ 'cf-ipcountry': 'RO' }))).toBe('RO');
    expect(extractCountryFromHeaders(new Headers({ 'x-vercel-ip-country': 'it' }))).toBe('IT');
    expect(
      extractCountryFromHeaders(
        new Headers({ 'cf-ipcountry': 'XX', 'cloudfront-viewer-country': 'DE' }),
      ),
    ).toBe('DE');
    expect(extractCountryFromHeaders(new Headers())).toBeNull();
  });

  it('negotiates ro/it from system language or country and defaults all other visitors to en', () => {
    // System language set to Romanian or Italian
    expect(negotiateLocaleFromHeader('ro-RO,ro;q=0.9,en;q=0.8')).toBe('ro');
    expect(negotiateLocaleFromHeader('it-IT,it;q=0.9,en;q=0.8')).toBe('it');
    expect(negotiateLocaleFromHeader('en-US,en;q=0.9,ro;q=0.8')).toBe('ro');
    expect(negotiateLocaleFromHeader('de-DE,de;q=0.9,it;q=0.7', 'DE')).toBe('it');

    // Located in Romania or Italy with English or other system language
    expect(negotiateLocaleFromHeader('en-US,en;q=0.9', 'RO')).toBe('ro');
    expect(negotiateLocaleFromHeader('en-GB,en;q=0.9', 'IT')).toBe('it');
    expect(negotiateLocaleFromHeader('fr-FR,fr;q=0.9', 'RO')).toBe('ro');

    // Region subtag fallback when no geo header is present
    expect(negotiateLocaleFromHeader('en-RO,en;q=0.9')).toBe('ro');
    expect(negotiateLocaleFromHeader('en-IT,en;q=0.9')).toBe('it');

    // All other visitors get English
    expect(negotiateLocaleFromHeader('de-DE,de;q=0.9,en-US;q=0.7', 'DE')).toBe('en');
    expect(negotiateLocaleFromHeader('fr-FR,de;q=0.8', 'FR')).toBe('en');
    expect(negotiateLocaleFromHeader('fr-FR,de;q=0.8')).toBe('en');
    expect(negotiateLocaleFromHeader(null)).toBe('en');
  });

  it('respects explicit cookie preference and flags client geo fallback only when geo header is absent', () => {
    expect(
      negotiateVisitorLocale({
        cookieLocale: 'en',
        acceptLanguage: 'ro-RO,ro;q=0.9',
        countryCode: 'RO',
      }),
    ).toEqual({ locale: 'en', needsClientGeoFallback: false });

    expect(
      negotiateVisitorLocale({
        acceptLanguage: 'en-US,en;q=0.9',
        countryCode: 'RO',
      }),
    ).toEqual({ locale: 'ro', needsClientGeoFallback: false });

    expect(
      negotiateVisitorLocale({
        acceptLanguage: 'en-US,en;q=0.9',
        countryCode: null,
      }),
    ).toEqual({ locale: 'en', needsClientGeoFallback: true });

    expect(
      negotiateVisitorLocale({
        acceptLanguage: 'de-DE,de;q=0.9',
        countryCode: 'DE',
      }),
    ).toEqual({ locale: 'en', needsClientGeoFallback: false });
  });

  it('returns Romanian dictionary as fallback for unsupported locales', () => {
    const fallbackDict = getDictionary('de');
    const roDict = getDictionary('ro');
    const enDict = getDictionary('en');

    expect(fallbackDict).toEqual(roDict);
    expect(roDict.nav.conditions).toBe('Condiții Live');
    expect(enDict.nav.conditions).toBe('Live Conditions');
  });

  it('uses localized search labels and public-facing footer copy across ro, en, and it', () => {
    const roDict = getDictionary('ro');
    const enDict = getDictionary('en');
    const itDict = getDictionary('it');

    expect(roDict.nav.searchPlaceholder).toBe('Căutare');
    expect(enDict.nav.searchPlaceholder).toBe('Search');
    expect(itDict.nav.searchPlaceholder).toBe('Cerca');

    for (const dict of [roDict, enDict, itDict]) {
      expect(dict.footer.chapterNote).not.toMatch(/Next\.js|@borsa\/shared|Mountain Cinema/i);
      expect(dict.footer.chapterNote.trim().length).toBeGreaterThan(20);
    }
  });
});
