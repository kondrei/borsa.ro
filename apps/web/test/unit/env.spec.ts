import { describe, expect, it } from 'vitest';
import { parsePublicEnv, parseServerEnv } from '@/lib/config';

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
});
