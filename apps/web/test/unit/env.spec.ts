import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CANONICAL_SITE_URL,
  parsePublicEnv,
  parseServerEnv,
  resolveSiteOrigin,
} from '@/lib/config';

describe('Environment config validation', () => {
  it('parses valid public env with NEXT_PUBLIC_BILLING_ENABLED defaulting to false', () => {
    const parsed = parsePublicEnv({
      NEXT_PUBLIC_API_URL: 'https://api.borsa.ro/',
      NEXT_PUBLIC_SITE_URL: 'https://borsa.ro/',
    });

    expect(parsed).toEqual({
      NEXT_PUBLIC_API_URL: 'https://api.borsa.ro',
      NEXT_PUBLIC_SITE_URL: 'https://borsa.ro',
      NEXT_PUBLIC_BILLING_ENABLED: false,
    });
  });

  it('parses NEXT_PUBLIC_BILLING_ENABLED=true and optional API_INTERNAL_URL on server', () => {
    const parsed = parseServerEnv({
      NEXT_PUBLIC_API_URL: 'https://api.borsa.ro',
      NEXT_PUBLIC_SITE_URL: 'https://borsa.ro',
      NEXT_PUBLIC_BILLING_ENABLED: 'true',
      API_INTERNAL_URL: 'http://api:3001/',
    });

    expect(parsed).toEqual({
      NEXT_PUBLIC_API_URL: 'https://api.borsa.ro',
      NEXT_PUBLIC_SITE_URL: 'https://borsa.ro',
      NEXT_PUBLIC_BILLING_ENABLED: true,
      API_INTERNAL_URL: 'http://api:3001',
    });
  });

  it('treats blank API_INTERNAL_URL as undefined', () => {
    const parsed = parseServerEnv({
      NEXT_PUBLIC_API_URL: 'http://localhost:3001',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      API_INTERNAL_URL: '   ',
    });

    expect(parsed.API_INTERNAL_URL).toBeUndefined();
  });

  it('fails fast when required public env vars are missing or invalid', () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_API_URL: 'not-a-url',
        NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      }),
    ).toThrow(/Invalid public environment configuration/);

    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_API_URL: 'http://localhost:3001',
      }),
    ).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });

  it('fails fast on invalid NEXT_PUBLIC_BILLING_ENABLED value', () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_API_URL: 'http://localhost:3001',
        NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
        NEXT_PUBLIC_BILLING_ENABLED: 'yes',
      }),
    ).toThrow(/NEXT_PUBLIC_BILLING_ENABLED/);
  });

  it('validates production site origin and rejects localhost unless explicitly allowed', () => {
    expect(
      resolveSiteOrigin({
        siteUrl: 'https://borsa.ro/',
        nodeEnv: 'production',
      }),
    ).toBe('https://borsa.ro');

    expect(() =>
      resolveSiteOrigin({
        siteUrl: 'http://localhost:3000',
        nodeEnv: 'production',
        allowLocalhostInProduction: false,
      }),
    ).toThrow(/loopback\/localhost URLs are forbidden in production/i);

    expect(() =>
      resolveSiteOrigin({
        siteUrl: '',
        nodeEnv: 'production',
      }),
    ).toThrow(/Invalid production NEXT_PUBLIC_SITE_URL/);

    expect(
      resolveSiteOrigin({
        siteUrl: 'http://localhost:3000/',
        nodeEnv: 'production',
        allowLocalhostInProduction: true,
      }),
    ).toBe('http://localhost:3000');

    expect(
      resolveSiteOrigin({
        siteUrl: undefined,
        nodeEnv: 'test',
      }),
    ).toBe(DEFAULT_CANONICAL_SITE_URL);
  });
});
