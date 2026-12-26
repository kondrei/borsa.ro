import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/core/config/env.schema.js';

const VALID_ENV = {
  DATABASE_URL: 'postgresql://borsa:secret@localhost:5432/borsa_test',
  CORS_ORIGINS: 'http://localhost:3000, https://borsa.ro',
  JWT_ACCESS_SECRET: 'test-access-secret-with-at-least-32-characters',
  JWT_REFRESH_SECRET: 'test-refresh-secret-with-at-least-32-characters',
};

describe('EnvSchema', () => {
  it('parses valid environment variables with secure defaults', () => {
    const env = parseEnv(VALID_ENV);

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3001);
    expect(env.DB_SSL).toBe(false);
    expect(env.DB_POOL_MAX).toBe(20);
    expect(env.TRUST_PROXY).toBe(false);
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:3000', 'https://borsa.ro']);
    expect(env.THROTTLE_DEFAULT_LIMIT).toBe(60);
    expect(env.THROTTLE_PUBLIC_LIMIT).toBe(30);
    expect(env.THROTTLE_AUTH_LIMIT).toBe(10);
    expect(env.CONDITIONS_CACHE_TTL_SECONDS).toBe(3600);
  });

  it('rejects missing DATABASE_URL', () => {
    expect(() => parseEnv({ CORS_ORIGINS: 'http://localhost:3000' })).toThrow(/DATABASE_URL/i);
  });

  it('rejects non-postgres DATABASE_URL', () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: 'mysql://user:pass@localhost:3306/db',
        CORS_ORIGINS: 'http://localhost:3000',
      }),
    ).toThrow(/DATABASE_URL/i);
  });

  it('rejects wildcard CORS_ORIGINS', () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: VALID_ENV.DATABASE_URL,
        CORS_ORIGINS: '*',
      }),
    ).toThrow(/wildcard/i);
  });

  it('parses TRUST_PROXY boolean and hop count values', () => {
    expect(parseEnv({ ...VALID_ENV, TRUST_PROXY: 'true' }).TRUST_PROXY).toBe(true);
    expect(parseEnv({ ...VALID_ENV, TRUST_PROXY: '1' }).TRUST_PROXY).toBe(1);
  });

  it('rejects missing or short JWT secrets', () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: VALID_ENV.DATABASE_URL,
        CORS_ORIGINS: VALID_ENV.CORS_ORIGINS,
        JWT_ACCESS_SECRET: 'short',
        JWT_REFRESH_SECRET: VALID_ENV.JWT_REFRESH_SECRET,
      }),
    ).toThrow(/JWT_ACCESS_SECRET/i);

    expect(() =>
      parseEnv({
        DATABASE_URL: VALID_ENV.DATABASE_URL,
        CORS_ORIGINS: VALID_ENV.CORS_ORIGINS,
        JWT_ACCESS_SECRET: VALID_ENV.JWT_ACCESS_SECRET,
      }),
    ).toThrow(/JWT_REFRESH_SECRET/i);
  });
});
