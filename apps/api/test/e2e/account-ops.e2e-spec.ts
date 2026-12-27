import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { DOMAIN_EVENT } from '../../src/common/events/domain-events.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { runSeed } from '../../src/core/database/seeds/seed.js';
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';
import { AuditLogEntity } from '../../src/modules/moderation/entities/audit-log.entity.js';
import { LocalMockMailProviderAdapter } from '../../src/modules/newsletter/adapters/local-mock-mail-provider.adapter.js';

function extractQueryToken(text: string): string {
  const match = /token=([A-Za-z0-9_-]+)/.exec(text);
  if (!match?.[1]) {
    throw new Error(`No token found in mail text: ${text}`);
  }
  return decodeURIComponent(match[1]);
}

async function createAccountOpsTestApp(envOverrides: Record<string, string>) {
  const previousEnv: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(envOverrides)) {
    previousEnv[key] = process.env[key];
    process.env[key] = value;
  }

  try {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();

    return {
      app,
      dataSource: moduleRef.get(DataSource),
      mailAdapter: moduleRef.get(LocalMockMailProviderAdapter),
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

describe('Chapter 9 Account Self-Service & Admin User Ops (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_ch9_e2e')
      .withUsername('borsa')
      .withPassword('borsa_ch9_e2e_pass')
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
      JWT_ACCESS_SECRET: 'e2e-ch9-access-secret-minimum-32-characters-long',
      JWT_REFRESH_SECRET: 'e2e-ch9-refresh-secret-minimum-32-characters-long',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
      AUTH_PUBLIC_BASE_URL: 'https://borsa.ro',
      AUTH_PASSWORD_RESET_TTL_SECONDS: '1800',
      AUTH_EMAIL_VERIFICATION_TTL_SECONDS: '86400',
      AUTH_ADMIN_INVITE_TTL_SECONDS: '259200',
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
    await migrationDs.runMigrations();
    await migrationDs.destroy();
  });

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('enforces self-service profile isolation, password change/reset, email verification, admin user ops, invitations, and audit logs', async () => {
    const ctx = await createAccountOpsTestApp(baseEnv);

    try {
      const server = ctx.app.getHttpServer();

      // 1. Bootstrap admin seed is idempotent
      const firstSeed = await runSeed(ctx.dataSource, {
        bootstrapAdmin: {
          email: 'bootstrap-admin@borsa.ro',
          password: 'BootstrapAdminPassword123!',
          displayName: 'Bootstrap Admin',
        },
      });
      expect(firstSeed.bootstrappedAdminEmail).toBe('bootstrap-admin@borsa.ro');

      const secondSeed = await runSeed(ctx.dataSource, {
        bootstrapAdmin: {
          email: 'bootstrap-admin@borsa.ro',
          password: 'BootstrapAdminPassword123!',
          displayName: 'Bootstrap Admin',
        },
      });
      expect(secondSeed.bootstrappedAdminEmail).toBe('bootstrap-admin@borsa.ro');

      const adminLogin = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'bootstrap-admin@borsa.ro',
          password: 'BootstrapAdminPassword123!',
        })
        .expect(200);
      const adminAccessToken = adminLogin.body.tokens.accessToken as string;
      const adminId = adminLogin.body.user.id as number;
      expect(adminLogin.body.user.role).toBe('admin');

      // 2. Unauthenticated /users/me returns 401
      await request(server).get('/api/v1/users/me').expect(401);

      // Register a standard member
      const registerRes = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'member-ch9@borsa.ro',
          password: 'InitialPassword123!',
          displayName: 'Ion Maramures',
        })
        .expect(201);
      const memberId = registerRes.body.user.id as number;
      const memberAccess1 = registerRes.body.tokens.accessToken as string;
      const memberRefresh1 = registerRes.body.tokens.refreshToken as string;

      // Second login to create a second active session
      const login2Res = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'member-ch9@borsa.ro',
          password: 'InitialPassword123!',
        })
        .expect(200);
      const memberRefresh2 = login2Res.body.tokens.refreshToken as string;

      // 3. Self-service profile read/update & strict rejection of role/status/email escalation
      const meRes = await request(server)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${memberAccess1}`)
        .expect(200);
      expect(meRes.body.email).toBe('member-ch9@borsa.ro');
      expect(meRes.body.passwordHash).toBeUndefined();

      await request(server)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${memberAccess1}`)
        .send({ displayName: 'Hacker', role: 'admin' })
        .expect(400);

      await request(server)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${memberAccess1}`)
        .send({ displayName: 'Hacker', status: 'suspended' })
        .expect(400);

      const patchMeRes = await request(server)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${memberAccess1}`)
        .send({ displayName: 'Ion din Borsa' })
        .expect(200);
      expect(patchMeRes.body.displayName).toBe('Ion din Borsa');

      // 4. Change password revokes other sessions while keeping current session active
      await request(server)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${memberAccess1}`)
        .send({
          currentPassword: 'WrongPassword123!',
          newPassword: 'ChangedPassword123!',
        })
        .expect(401);

      const changePwdRes = await request(server)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${memberAccess1}`)
        .send({
          currentPassword: 'InitialPassword123!',
          newPassword: 'ChangedPassword123!',
        })
        .expect(200);
      expect(changePwdRes.body.changed).toBe(true);
      expect(changePwdRes.body.revokedOtherSessionsCount).toBe(1);

      // Other session refresh token is now revoked (401)
      await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: memberRefresh2 })
        .expect(401);

      // Current session refresh token still works
      const rotatedAfterChange = await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: memberRefresh1 })
        .expect(200);
      const memberRefreshAfterChange = rotatedAfterChange.body.tokens.refreshToken as string;
      const memberAccessAfterChange = rotatedAfterChange.body.tokens.accessToken as string;

      // 5. Email verification lifecycle + replay rejection
      ctx.mailAdapter.clearSentMessages();
      await request(server)
        .post('/api/v1/auth/resend-verification')
        .set('Authorization', `Bearer ${memberAccessAfterChange}`)
        .expect(200);

      const verifyMail = ctx.mailAdapter.getSentMessages()[0];
      expect(verifyMail).toBeDefined();
      const verifyToken = extractQueryToken(verifyMail ? verifyMail.text : '');

      const verifyRes = await request(server)
        .post('/api/v1/auth/verify-email')
        .send({ token: verifyToken })
        .expect(200);
      expect(verifyRes.body.user.emailVerifiedAt).not.toBeNull();

      // Replay rejected with 409
      await request(server)
        .post('/api/v1/auth/verify-email')
        .send({ token: verifyToken })
        .expect(409);

      // Resend after already verified rejected with 409
      await request(server)
        .post('/api/v1/auth/resend-verification')
        .set('Authorization', `Bearer ${memberAccessAfterChange}`)
        .expect(409);

      // 6. Forgot-password (enumeration-safe) + reset-password (revokes all sessions + replay rejection)
      ctx.mailAdapter.clearSentMessages();
      const unknownForgot = await request(server)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'does-not-exist@borsa.ro' })
        .expect(200);
      expect(unknownForgot.body).toEqual({ accepted: true });
      expect(ctx.mailAdapter.getSentMessages()).toHaveLength(0);

      const knownForgot = await request(server)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'member-ch9@borsa.ro' })
        .expect(200);
      expect(knownForgot.body).toEqual({ accepted: true });
      const resetMail = ctx.mailAdapter.getSentMessages()[0];
      expect(resetMail).toBeDefined();
      const resetToken = extractQueryToken(resetMail ? resetMail.text : '');

      const resetRes = await request(server)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: 'ResetPassword456!',
        })
        .expect(200);
      expect(resetRes.body.reset).toBe(true);
      expect(resetRes.body.revokedSessionsCount).toBeGreaterThanOrEqual(1);

      // Existing refresh token is immediately invalidated after password reset
      await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: memberRefreshAfterChange })
        .expect(401);

      // Replaying reset token is rejected (409)
      await request(server)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: 'AnotherPassword789!',
        })
        .expect(409);

      // Member can log in with the new password
      const reloginRes = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'member-ch9@borsa.ro',
          password: 'ResetPassword456!',
        })
        .expect(200);
      const memberRefreshBeforeSuspend = reloginRes.body.tokens.refreshToken as string;
      const memberAccessForRbacCheck = reloginRes.body.tokens.accessToken as string;

      // 7. Admin user listing & status transitions (RBAC, self-suspension block, session revocation)
      await request(server)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${memberAccessForRbacCheck}`)
        .expect(403);

      const adminListRes = await request(server)
        .get('/api/v1/admin/users?search=Ion%20din%20Borsa&role=member&status=active')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      expect(adminListRes.body.items).toHaveLength(1);
      expect(adminListRes.body.items[0].id).toBe(memberId);

      // Admin cannot suspend themselves (409)
      await request(server)
        .patch(`/api/v1/admin/users/${adminId}/status`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ status: 'suspended', reason: 'should fail' })
        .expect(409);

      // Admin suspends member -> revokes all active sessions immediately
      const suspendRes = await request(server)
        .patch(`/api/v1/admin/users/${memberId}/status`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ status: 'suspended', reason: 'Policy violation' })
        .expect(200);
      expect(suspendRes.body.user.status).toBe('suspended');
      expect(suspendRes.body.revokedSessionsCount).toBeGreaterThanOrEqual(1);

      await request(server)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: memberRefreshBeforeSuspend })
        .expect(401);

      await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'member-ch9@borsa.ro',
          password: 'ResetPassword456!',
        })
        .expect(403);

      // Admin re-activates member
      const reactivateRes = await request(server)
        .patch(`/api/v1/admin/users/${memberId}/status`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ status: 'active', reason: 'Issue resolved' })
        .expect(200);
      expect(reactivateRes.body.user.status).toBe('active');

      // 8. Admin invitation flow + acceptance + replay rejection
      ctx.mailAdapter.clearSentMessages();
      const inviteRes = await request(server)
        .post('/api/v1/admin/invitations')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          email: 'new-moderator@borsa.ro',
          displayName: 'Maria Moderator',
          role: 'moderator',
        })
        .expect(201);
      expect(inviteRes.body.user.role).toBe('moderator');
      expect(inviteRes.body.user.status).toBe('pending_verification');

      const inviteMail = ctx.mailAdapter.getSentMessages()[0];
      expect(inviteMail).toBeDefined();
      const inviteToken = extractQueryToken(inviteMail ? inviteMail.text : '');

      const acceptRes = await request(server)
        .post('/api/v1/auth/accept-invitation')
        .send({
          token: inviteToken,
          password: 'ModeratorPassword123!',
          displayName: 'Maria M.',
        })
        .expect(200);
      expect(acceptRes.body.user.role).toBe('moderator');
      expect(acceptRes.body.user.status).toBe('active');
      expect(acceptRes.body.user.displayName).toBe('Maria M.');
      expect(acceptRes.body.user.emailVerifiedAt).not.toBeNull();

      // Replay rejected (409)
      await request(server)
        .post('/api/v1/auth/accept-invitation')
        .send({
          token: inviteToken,
          password: 'ModeratorPassword123!',
        })
        .expect(409);

      // 9. Verify all Chapter 9 security events were persisted in audit_logs
      const auditRepo = ctx.dataSource.getRepository(AuditLogEntity);
      const logs = await auditRepo.find({ order: { id: 'ASC' } });
      const actions = new Set(logs.map((entry) => entry.action));

      expect(actions.has(DOMAIN_EVENT.USER_PROFILE_UPDATED)).toBe(true);
      expect(actions.has(DOMAIN_EVENT.USER_PASSWORD_CHANGED)).toBe(true);
      expect(actions.has(DOMAIN_EVENT.USER_PASSWORD_RESET_REQUESTED)).toBe(true);
      expect(actions.has(DOMAIN_EVENT.USER_PASSWORD_RESET_COMPLETED)).toBe(true);
      expect(actions.has(DOMAIN_EVENT.USER_EMAIL_VERIFIED)).toBe(true);
      expect(actions.has(DOMAIN_EVENT.USER_STATUS_CHANGED)).toBe(true);
      expect(actions.has(DOMAIN_EVENT.USER_INVITATION_CREATED)).toBe(true);

      // Verify bootstrap admin exists once in DB
      const userRepo = ctx.dataSource.getRepository(UserEntity);
      const bootstrapUsers = await userRepo.findBy({ email: 'bootstrap-admin@borsa.ro' });
      expect(bootstrapUsers).toHaveLength(1);
    } finally {
      await ctx.close();
    }
  });
});
