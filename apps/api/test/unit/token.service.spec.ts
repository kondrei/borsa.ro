import { UnauthorizedException } from '@nestjs/common';
import { decodeJwt } from 'jose';
import { describe, expect, it } from 'vitest';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnv, type NodeEnv } from '../../src/core/config/env.schema.js';
import { TokenService } from '../../src/modules/auth/token.service.js';

function createTokenService(nodeEnv: NodeEnv, accessTtlSeconds = '900'): TokenService {
  const env = parseEnv({
    NODE_ENV: nodeEnv,
    DATABASE_URL: 'postgresql://borsa:secret@localhost:5432/borsa_test',
    CORS_ORIGINS: 'http://localhost:3000',
    JWT_ACCESS_SECRET: 'unit-test-access-secret-minimum-32-characters',
    JWT_REFRESH_SECRET: 'unit-test-refresh-secret-minimum-32-characters',
    JWT_ACCESS_TTL_SECONDS: accessTtlSeconds,
  });
  return new TokenService(new AppConfigService(env));
}

describe('TokenService (unit)', () => {
  it('signs access tokens without an exp claim in development', async () => {
    const tokenService = createTokenService('development');

    expect(tokenService.accessTokenTtlSeconds).toBeNull();

    const token = await tokenService.signAccessToken({
      userId: 1,
      email: 'dev@borsa.ro',
      role: 'member',
      sessionId: 10,
    });

    const payload = decodeJwt(token);
    expect(payload.exp).toBeUndefined();
    expect(payload.iat).toBeTypeOf('number');

    const verified = await tokenService.verifyAccessToken(token);
    expect(verified).toEqual({
      id: 1,
      email: 'dev@borsa.ro',
      role: 'member',
      sessionId: 10,
    });
  });

  it('sets an exp claim in non-development environments and rejects tokens without exp', async () => {
    const devTokenService = createTokenService('development');
    const prodTokenService = createTokenService('production', '900');

    expect(prodTokenService.accessTokenTtlSeconds).toBe(900);

    const prodToken = await prodTokenService.signAccessToken({
      userId: 2,
      email: 'prod@borsa.ro',
      role: 'admin',
      sessionId: 20,
    });

    const payload = decodeJwt(prodToken);
    expect(payload.iat).toBeTypeOf('number');
    expect(payload.exp).toBe((payload.iat ?? 0) + 900);

    const verified = await prodTokenService.verifyAccessToken(prodToken);
    expect(verified).toEqual({
      id: 2,
      email: 'prod@borsa.ro',
      role: 'admin',
      sessionId: 20,
    });

    const nonExpiringToken = await devTokenService.signAccessToken({
      userId: 2,
      email: 'prod@borsa.ro',
      role: 'admin',
      sessionId: 20,
    });

    await expect(prodTokenService.verifyAccessToken(nonExpiringToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
