import 'reflect-metadata';
import { Controller, Get } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { CurrentUser, Public, Roles } from '../../src/common/decorators/index.js';
import type { AuthenticatedUser } from '../../src/common/ports/user-read.port.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';

@Controller('rbac-probe')
class RbacProbeController {
  @Public()
  @Get('public')
  public publicRoute() {
    return { scope: 'public' };
  }

  @Get('member')
  public memberRoute(@CurrentUser() user: AuthenticatedUser) {
    return { userId: user.id, role: user.role };
  }

  @Roles('admin')
  @Get('admin-only')
  public adminOnlyRoute(@CurrentUser() user: AuthenticatedUser) {
    return { userId: user.id, role: user.role };
  }
}

async function createAuthTestApp(envOverrides: Record<string, string>) {
  const previousEnv: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(envOverrides)) {
    previousEnv[key] = process.env[key];
    process.env[key] = value;
  }

  try {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [RbacProbeController],
    }).compile();

    const app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();

    return {
      app,
      dataSource: moduleRef.get(DataSource),
      close: async () => {
        await app.close();
        for (const [key, value] of Object.entries(previousEnv)) {
          if (value === undefined) {
            delete process.env[key];
          } else {
            process.env[key] = value;
          }
        }
      },
    };
  } catch (error) {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    throw error;
  }
}

describe('Chapter 2 Auth & RBAC (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_auth_e2e')
      .withUsername('borsa')
      .withPassword('borsa_auth_e2e_pass')
      .start();

    databaseUrl = container.getConnectionUri();
    baseEnv = {
      NODE_ENV: 'test',
      PORT: '3001',
      DATABASE_URL: databaseUrl,
      DB_SSL: 'false',
      DB_POOL_MAX: '5',
      CORS_ORIGINS: 'http://localhost:3000',
      TRUST_PROXY: 'false',
      LOG_LEVEL: 'silent',
      REQUEST_TIMEOUT_MS: '15000',
      THROTTLE_DEFAULT_TTL_MS: '60000',
      THROTTLE_DEFAULT_LIMIT: '120',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '120',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '60',
      JWT_ACCESS_SECRET: 'e2e-auth-access-secret-minimum-32-characters-long',
      JWT_REFRESH_SECRET: 'e2e-auth-refresh-secret-minimum-32-characters-long',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
    };

    const migrationDs = new DataSource(
      buildDataSourceOptions({
        databaseUrl,
        dbSsl: false,
        dbPoolMax: 5,
        isDevelopment: false,
      }),
    );
    await migrationDs.initialize();
    try {
      await migrationDs.runMigrations();
    } finally {
      await migrationDs.destroy();
    }
  }, 120000);

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('registers, logs in, rotates refresh tokens, and revokes the family on token reuse', async () => {
    const instance = await createAuthTestApp(baseEnv);
    try {
      const server = instance.app.getHttpServer();

      const registerRes = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'Elena@Borsa.ro',
          password: 'SuperSecurePassword123!',
          displayName: 'Elena Pop',
        })
        .expect(201);

      expect(registerRes.body.user).toMatchObject({
        id: 1,
        email: 'elena@borsa.ro',
        displayName: 'Elena Pop',
        role: 'member',
        status: 'active',
      });
      expect(registerRes.body.user.passwordHash).toBeUndefined();
      expect(registerRes.body.tokens.tokenType).toBe('Bearer');

      const duplicateRes = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'elena@borsa.ro',
          password: 'SuperSecurePassword123!',
          displayName: 'Elena Duplicate',
        })
        .expect(409);

      expect(duplicateRes.headers['content-type']).toContain('application/problem+json');
      expect(duplicateRes.body.status).toBe(409);

      const badLoginRes = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'elena@borsa.ro',
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect(badLoginRes.headers['content-type']).toContain('application/problem+json');

      const loginRes = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'elena@borsa.ro',
          password: 'SuperSecurePassword123!',
        })
        .expect(200);

      const firstRefreshToken: string = loginRes.body.tokens.refreshToken;
      const accessToken: string = loginRes.body.tokens.accessToken;

      const meRes = await request(server)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(meRes.headers['cache-control']).toBe('no-store');
      expect(meRes.body.email).toBe('elena@borsa.ro');

      const rotatedRes = await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: firstRefreshToken })
        .expect(200);

      const secondRefreshToken: string = rotatedRes.body.tokens.refreshToken;
      expect(secondRefreshToken).not.toBe(firstRefreshToken);

      const reuseRes = await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: firstRefreshToken })
        .expect(401);

      expect(reuseRes.headers['content-type']).toContain('application/problem+json');
      expect(reuseRes.body.detail).toContain('reuse');

      const familyRevokedRes = await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: secondRefreshToken })
        .expect(401);

      expect(familyRevokedRes.headers['content-type']).toContain('application/problem+json');
    } finally {
      await instance.close();
    }
  });

  it('enforces default-deny 401, @Public() access, @Roles() 403, and SessionOwnershipPolicy', async () => {
    const instance = await createAuthTestApp(baseEnv);
    try {
      const server = instance.app.getHttpServer();

      await request(server).get('/api/v1/rbac-probe/public').expect(200);
      await request(server).get('/api/v1/rbac-probe/member').expect(401);
      await request(server).get('/api/v1/auth/me').expect(401);

      const memberA = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'member-a@borsa.ro',
          password: 'MemberAPassword123!',
          displayName: 'Member A',
        })
        .expect(201);

      const memberB = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'member-b@borsa.ro',
          password: 'MemberBPassword123!',
          displayName: 'Member B',
        })
        .expect(201);

      const memberAToken: string = memberA.body.tokens.accessToken;
      const memberBToken: string = memberB.body.tokens.accessToken;

      await request(server)
        .get('/api/v1/rbac-probe/member')
        .set('Authorization', `Bearer ${memberAToken}`)
        .expect(200);

      const forbiddenRoleRes = await request(server)
        .get('/api/v1/rbac-probe/admin-only')
        .set('Authorization', `Bearer ${memberAToken}`)
        .expect(403);

      expect(forbiddenRoleRes.headers['content-type']).toContain('application/problem+json');

      const memberASessions = await request(server)
        .get('/api/v1/auth/sessions')
        .set('Authorization', `Bearer ${memberAToken}`)
        .expect(200);

      const memberASessionId: number = memberASessions.body.sessions[0].id;
      expect(typeof memberASessionId).toBe('number');
      expect(Number.isInteger(memberASessionId) && memberASessionId > 0).toBe(true);

      await request(server)
        .delete('/api/v1/auth/sessions/11111111-1111-4111-8111-111111111111')
        .set('Authorization', `Bearer ${memberAToken}`)
        .expect(400);

      await request(server)
        .delete(`/api/v1/auth/sessions/${memberASessionId}`)
        .set('Authorization', `Bearer ${memberBToken}`)
        .expect(403);

      const revokeOwnRes = await request(server)
        .delete(`/api/v1/auth/sessions/${memberASessionId}`)
        .set('Authorization', `Bearer ${memberAToken}`)
        .expect(200);
      expect(revokeOwnRes.body.revokedCount).toBe(1);

      await instance.dataSource
        .getRepository(UserEntity)
        .update({ id: memberB.body.user.id }, { role: 'admin' });

      const adminLogin = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'member-b@borsa.ro',
          password: 'MemberBPassword123!',
        })
        .expect(200);

      const adminToken: string = adminLogin.body.tokens.accessToken;

      const adminRouteRes = await request(server)
        .get('/api/v1/rbac-probe/admin-only')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(adminRouteRes.body.role).toBe('admin');

      const logoutAllRes = await request(server)
        .post('/api/v1/auth/logout-all')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(logoutAllRes.body.revokedCount).toBeGreaterThanOrEqual(1);
    } finally {
      await instance.close();
    }
  });

  it('exposes OAuth provider strategy stubs and enforces stricter auth throttling (429)', async () => {
    const instance = await createAuthTestApp({
      ...baseEnv,
      THROTTLE_DEFAULT_LIMIT: '60',
      THROTTLE_AUTH_LIMIT: '2',
      THROTTLE_AUTH_TTL_MS: '60000',
    });

    try {
      const server = instance.app.getHttpServer();

      const statusRes = await request(server)
        .get('/api/v1/auth/oauth/google/status')
        .expect(200);
      expect(statusRes.body).toEqual({ provider: 'google', configured: false });

      const callbackRes = await request(server)
        .post('/api/v1/auth/oauth/google/callback')
        .send({ code: 'dummy-code', state: 'dummy-state-1234' })
        .expect(501);
      expect(callbackRes.headers['content-type']).toContain('application/problem+json');

      await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@borsa.ro', password: 'Password123!' })
        .expect(401);

      await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@borsa.ro', password: 'Password123!' })
        .expect(401);

      const throttledRes = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@borsa.ro', password: 'Password123!' })
        .expect(429);

      expect(throttledRes.headers['content-type']).toContain('application/problem+json');
      expect(throttledRes.body.status).toBe(429);
    } finally {
      await instance.close();
    }
  });
});
