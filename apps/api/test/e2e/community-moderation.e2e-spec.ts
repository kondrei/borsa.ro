import 'reflect-metadata';
import {
  ABUSE_REPORT_REASON,
  ABUSE_REPORT_STATUS,
  COMMUNITY_POST_KIND,
  COMMUNITY_POST_STATUS,
  MODERATION_DECISION_ACTION,
  MODERATION_TARGET_TYPE,
  USER_ROLE,
} from '@borsa/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../../src/app.bootstrap.js';
import { AppModule } from '../../src/app.module.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';

async function createTestApp(envOverrides: Record<string, string>) {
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

interface AuthSessionFixture {
  readonly userId: number;
  readonly accessToken: string;
  readonly refreshToken: string;
}

async function registerAndLogin(
  app: NestExpressApplication,
  dataSource: DataSource,
  email: string,
  displayName: string,
  role?: (typeof USER_ROLE)[keyof typeof USER_ROLE],
): Promise<AuthSessionFixture> {
  const password = 'StrongPassword123!';
  const registerRes = await request(app.getHttpServer())
    .post('/api/v1/auth/register')
    .send({ email, password, displayName })
    .expect(201);

  const userId = registerRes.body.user.id as number;
  if (role && role !== USER_ROLE.MEMBER) {
    await dataSource
      .getRepository(UserEntity)
      .createQueryBuilder()
      .update(UserEntity)
      .set({ role })
      .where('id = :id', { id: userId })
      .execute();

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return {
      userId,
      accessToken: loginRes.body.tokens.accessToken as string,
      refreshToken: loginRes.body.tokens.refreshToken as string,
    };
  }

  return {
    userId,
    accessToken: registerRes.body.tokens.accessToken as string,
    refreshToken: registerRes.body.tokens.refreshToken as string,
  };
}

describe('Chapter 6 Community & Moderation (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_community_e2e')
      .withUsername('borsa')
      .withPassword('borsa_test_pw')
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
      THROTTLE_DEFAULT_LIMIT: '300',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '300',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '100',
      JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-characters-long',
      JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-characters-long',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
      COMMUNITY_MONTHLY_SMALL_AD_LIMIT: '2',
    };

    const migrationDs = new DataSource(
      buildDataSourceOptions({
        databaseUrl,
        dbSsl: false,
        dbPoolMax: 2,
        isDevelopment: false,
      }),
    );
    await migrationDs.initialize();
    await migrationDs.runMigrations();
    await migrationDs.destroy();
  }, 60000);

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('enforces auth, monthly small-ad quota, memorial consent, moderation state machine, PII redaction, abuse reports, admin role updates, and audit logs', async () => {
    const ctx = await createTestApp(baseEnv);
    try {
      const memberA = await registerAndLogin(
        ctx.app,
        ctx.dataSource,
        'member-a@borsa.ro',
        'Member A',
      );
      const memberB = await registerAndLogin(
        ctx.app,
        ctx.dataSource,
        'member-b@borsa.ro',
        'Member B',
      );
      const moderator = await registerAndLogin(
        ctx.app,
        ctx.dataSource,
        'moderator@borsa.ro',
        'Moderator User',
        USER_ROLE.MODERATOR,
      );
      const admin = await registerAndLogin(
        ctx.app,
        ctx.dataSource,
        'admin@borsa.ro',
        'Admin User',
        USER_ROLE.ADMIN,
      );

      // 1. Default-deny auth + strict schema unknown field rejection
      await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .send({
          kind: COMMUNITY_POST_KIND.SMALL_AD,
          title: 'Unauth post',
          body: 'This should be rejected with 401.',
        })
        .expect(401);

      await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .send({
          kind: COMMUNITY_POST_KIND.SMALL_AD,
          title: 'Strict schema test',
          body: 'Unknown field should trigger 400.',
          unexpectedField: 'boom',
        })
        .expect(400);

      // 2. Monthly small-ad quota (limit = 2)
      const ad1Res = await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .send({
          kind: COMMUNITY_POST_KIND.SMALL_AD,
          title: 'Vând schiuri de tură',
          body: 'Schiuri în stare foarte bună, folosite două sezoane în Borșa.',
          priceRon: 1200,
          locationLabel: 'Borșa Centru',
          contact: {
            contactName: 'Ion Vasile',
            contactPhone: '+40740111222',
            contactEmail: 'ion.vasile@example.com',
          },
          submitForReview: true,
        })
        .expect(201);

      const ad1Id = ad1Res.body.id as number;
      expect(ad1Res.body.status).toBe(COMMUNITY_POST_STATUS.PENDING_REVIEW);
      expect(ad1Res.body.contactPhone).toBe('+40740111222');

      const ad2Res = await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .send({
          kind: COMMUNITY_POST_KIND.SMALL_AD,
          title: 'Închiriez garaj lângă centru',
          body: 'Garaj spațios disponibil pe termen lung în zona centrală.',
          priceRon: 300,
        })
        .expect(201);

      const ad2Id = ad2Res.body.id as number;
      expect(ad2Res.body.status).toBe(COMMUNITY_POST_STATUS.DRAFT);

      // 3rd small ad in the same calendar month must be rejected (422)
      await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .send({
          kind: COMMUNITY_POST_KIND.SMALL_AD,
          title: 'Al treilea anunț luna aceasta',
          body: 'Acest anunț ar trebui blocat de cota lunară gratuită.',
        })
        .expect(422);

      // 3. Memorial family-consent validation
      await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .send({
          kind: COMMUNITY_POST_KIND.MEMORIAL,
          title: 'In memoriam fără acord',
          body: 'Anunț comemorativ fără metadatele obligatorii de acord al familiei.',
        })
        .expect(400);

      const memorialRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/community/posts')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .send({
          kind: COMMUNITY_POST_KIND.MEMORIAL,
          title: 'In memoriam Gheorghe Timiș',
          body: 'Cu adâncă durere anunțăm trecerea în neființă. Slujba are loc sâmbătă.',
          locationLabel: 'Biserica Borșa',
          contact: {
            contactName: 'Elena Timiș',
            contactPhone: '+40740999888',
          },
          memorialConsent: {
            familyContactName: 'Elena Timiș',
            familyRelationship: 'soție',
            familyContactPhone: '+40740999888',
            consentConfirmed: true,
            notes: 'Acord confirmat telefonic',
          },
          submitForReview: true,
        })
        .expect(201);

      const memorialId = memorialRes.body.id as number;
      expect(memorialRes.body.memorialConsent.familyContactName).toBe('Elena Timiș');

      // 4. Ownership policy (memberB cannot access or modify memberA's posts)
      await request(ctx.app.getHttpServer())
        .patch(`/api/v1/community/posts/${ad2Id}`)
        .set('Authorization', `Bearer ${memberB.accessToken}`)
        .send({ title: 'Unauthorized edit attempt' })
        .expect(403);

      await request(ctx.app.getHttpServer())
        .get(`/api/v1/community/posts/mine/${ad1Id}`)
        .set('Authorization', `Bearer ${memberB.accessToken}`)
        .expect(403);

      // 5. Moderation queue, illegal state transition 409, and approval
      await request(ctx.app.getHttpServer())
        .get('/api/v1/moderation/queue')
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .expect(403);

      const queueRes = await request(ctx.app.getHttpServer())
        .get('/api/v1/moderation/queue')
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .expect(200);

      expect(queueRes.body.items.length).toBeGreaterThanOrEqual(2);

      // Illegal transition: approving a draft post (ad2Id) must return 409
      await request(ctx.app.getHttpServer())
        .post(`/api/v1/moderation/posts/${ad2Id}/decisions`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send({ action: MODERATION_DECISION_ACTION.APPROVE })
        .expect(409);

      // Approve ad1 and memorial
      const approveAd1Res = await request(ctx.app.getHttpServer())
        .post(`/api/v1/moderation/posts/${ad1Id}/decisions`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send({ action: MODERATION_DECISION_ACTION.APPROVE })
        .expect(201);

      expect(approveAd1Res.body.nextStatus).toBe(COMMUNITY_POST_STATUS.PUBLISHED);

      await request(ctx.app.getHttpServer())
        .post(`/api/v1/moderation/posts/${memorialId}/decisions`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send({ action: MODERATION_DECISION_ACTION.APPROVE })
        .expect(201);

      // 6. PII redaction on public list & detail
      const publicListRes = await request(ctx.app.getHttpServer())
        .get('/api/v1/community/posts')
        .expect(200);

      expect(publicListRes.body.items).toHaveLength(2);
      for (const item of publicListRes.body.items as Array<Record<string, unknown>>) {
        expect(item['hasContactInfo']).toBe(true);
        expect(item['contactName']).toBeUndefined();
        expect(item['contactPhone']).toBeUndefined();
        expect(item['contactEmail']).toBeUndefined();
        expect(item['memorialConsent']).toBeUndefined();
        expect(item['authorId']).toBeUndefined();
      }

      const publicDetailRes = await request(ctx.app.getHttpServer())
        .get(`/api/v1/community/posts/${memorialId}`)
        .expect(200);
      expect(publicDetailRes.body.memorialConsent).toBeUndefined();
      expect(publicDetailRes.body.contactPhone).toBeUndefined();

      // Owner detail endpoint returns unredacted info
      const ownerDetailRes = await request(ctx.app.getHttpServer())
        .get(`/api/v1/community/posts/mine/${memorialId}`)
        .set('Authorization', `Bearer ${memberA.accessToken}`)
        .expect(200);
      expect(ownerDetailRes.body.memorialConsent.familyContactName).toBe('Elena Timiș');
      expect(ownerDetailRes.body.contactPhone).toBe('+40740999888');

      // 7. Abuse report + transactional flagging
      const reportRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/moderation/reports')
        .send({
          targetType: MODERATION_TARGET_TYPE.COMMUNITY_POST,
          targetId: ad1Id,
          reason: ABUSE_REPORT_REASON.SPAM,
          details: 'Duplicate commercial listing posted multiple times.',
        })
        .expect(201);

      const reportId = reportRes.body.id as number;
      expect(reportRes.body.status).toBe(ABUSE_REPORT_STATUS.OPEN);

      const reviewedReportRes = await request(ctx.app.getHttpServer())
        .patch(`/api/v1/moderation/reports/${reportId}`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send({
          status: ABUSE_REPORT_STATUS.RESOLVED_ACTION_TAKEN,
          resolutionNote: 'Confirmed duplicate listing, post flagged.',
          flagTargetPost: true,
        })
        .expect(200);

      expect(reviewedReportRes.body.status).toBe(ABUSE_REPORT_STATUS.RESOLVED_ACTION_TAKEN);

      // Flagged post is no longer visible on public detail
      await request(ctx.app.getHttpServer()).get(`/api/v1/community/posts/${ad1Id}`).expect(404);

      // 8. Admin role-change endpoint (PATCH /api/v1/admin/users/:id/role)
      await request(ctx.app.getHttpServer())
        .patch(`/api/v1/admin/users/${memberB.userId}/role`)
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .send({ role: USER_ROLE.CONTRIBUTOR })
        .expect(403);

      // Admin cannot change own role
      await request(ctx.app.getHttpServer())
        .patch(`/api/v1/admin/users/${admin.userId}/role`)
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({ role: USER_ROLE.MEMBER })
        .expect(409);

      // Admin promotes memberB to contributor and revokes active sessions
      const roleChangeRes = await request(ctx.app.getHttpServer())
        .patch(`/api/v1/admin/users/${memberB.userId}/role`)
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({
          role: USER_ROLE.CONTRIBUTOR,
          reason: 'Trusted local contributor',
        })
        .expect(200);

      expect(roleChangeRes.body.previousRole).toBe(USER_ROLE.MEMBER);
      expect(roleChangeRes.body.user.role).toBe(USER_ROLE.CONTRIBUTOR);
      expect(roleChangeRes.body.revokedSessionsCount).toBeGreaterThanOrEqual(1);

      // Old refresh token for memberB must now be rejected
      await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: memberB.refreshToken })
        .expect(401);

      // 9. Audit logs (admin-only, domain-event-driven)
      await request(ctx.app.getHttpServer())
        .get('/api/v1/moderation/audit-logs')
        .set('Authorization', `Bearer ${moderator.accessToken}`)
        .expect(403);

      const auditRes = await request(ctx.app.getHttpServer())
        .get('/api/v1/moderation/audit-logs')
        .query({ limit: '50' })
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .expect(200);

      const actions = (auditRes.body.items as Array<{ action: string }>).map((item) => item.action);
      expect(actions).toContain('community.post.created');
      expect(actions).toContain('community.post.submitted');
      expect(actions).toContain('community.post.moderated');
      expect(actions).toContain('moderation.abuse_report.created');
      expect(actions).toContain('moderation.abuse_report.reviewed');
      expect(actions).toContain('user.role_changed');
    } finally {
      await ctx.close();
    }
  }, 60000);
});
