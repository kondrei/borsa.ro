import 'reflect-metadata';
import {
  CONTENT_LOCALE,
  NEWSLETTER_CONSENT_SOURCE,
  NEWSLETTER_TOPIC,
  SUBSCRIBER_STATUS,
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
import { LocalMockMailProviderAdapter } from '../../src/modules/newsletter/adapters/local-mock-mail-provider.adapter.js';
import { SubscriberEntity } from '../../src/modules/newsletter/entities/subscriber.entity.js';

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

function extractTokenFromText(text: string, pathSegment: 'confirm' | 'unsubscribe'): string {
  const regex = new RegExp(`/newsletter/${pathSegment}\\?token=([a-f0-9]+)`, 'i');
  const match = regex.exec(text);
  if (!match?.[1]) {
    throw new Error(`Could not extract ${pathSegment} token from email text: ${text}`);
  }
  return match[1];
}

describe('Chapter 7 Newsletter (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_newsletter_e2e')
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
      JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-chars-0001',
      JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-chars-0002',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
      CONDITIONS_SCHEDULER_ENABLED: 'false',
      NEWSLETTER_PUBLIC_BASE_URL: 'https://borsa.ro',
      NEWSLETTER_CONFIRM_TTL_SECONDS: '86400',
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
    await container.stop();
  });

  it('completes double opt-in, preference updates, one-click unsubscribe, re-subscribe, and RBAC admin listing', async () => {
    const ctx = await createTestApp(baseEnv);

    try {
      const server = ctx.app.getHttpServer();

      // Reject missing GDPR consent or unknown fields with 400
      await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'reader@borsa.ro',
          consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
          consentAccepted: false,
        })
        .expect(400);

      await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'reader@borsa.ro',
          consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
          consentAccepted: true,
          injectedField: 'nope',
        })
        .expect(400);

      // 1. Subscribe with GDPR consent -> 202 + dispatches confirmation email
      const subscribeRes = await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'Reader@Borsa.RO',
          locale: CONTENT_LOCALE.RO,
          consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
          consentAccepted: true,
          topics: [NEWSLETTER_TOPIC.WEEKLY_DIGEST, NEWSLETTER_TOPIC.EVENTS_WEEKEND],
        })
        .expect(202);

      expect(subscribeRes.body.status).toBe(SUBSCRIBER_STATUS.PENDING_CONFIRMATION);

      const sent = ctx.mailAdapter.getSentMessages();
      expect(sent.length).toBe(1);
      const firstEmail = sent[0];
      expect(firstEmail?.to).toBe('reader@borsa.ro');
      expect(firstEmail?.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');

      const confirmToken = extractTokenFromText(firstEmail?.text ?? '', 'confirm');
      const unsubscribeToken = extractTokenFromText(firstEmail?.text ?? '', 'unsubscribe');

      // Invalid confirmation token -> 404
      await request(server)
        .post('/api/v1/newsletter/confirm')
        .send({ token: '0123456789abcdef0123456789abcdef' })
        .expect(404);

      // 2. Confirm subscription -> 200 confirmed
      const confirmRes = await request(server)
        .post('/api/v1/newsletter/confirm')
        .send({ token: confirmToken })
        .expect(200);

      expect(confirmRes.body.status).toBe(SUBSCRIBER_STATUS.CONFIRMED);
      expect(confirmRes.body.subscriber.email).toBe('reader@borsa.ro');
      expect(confirmRes.body.subscriber.confirmedAt).toBeTruthy();
      expect(confirmRes.body.subscriber.consentSource).toBe(
        NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
      );
      expect(confirmRes.body.subscriber.consentGivenAt).toBeTruthy();
      expect(confirmRes.body.subscriber.confirmTokenHash).toBeUndefined();
      expect(confirmRes.body.subscriber.unsubscribeTokenHash).toBeUndefined();

      // Reusing confirmation token -> 404
      await request(server)
        .post('/api/v1/newsletter/confirm')
        .send({ token: confirmToken })
        .expect(404);

      // Re-subscribing an already confirmed email is idempotent and does not send another email
      const duplicateRes = await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'reader@borsa.ro',
          consentSource: NEWSLETTER_CONSENT_SOURCE.ARTICLE_INLINE,
          consentAccepted: true,
        })
        .expect(202);
      expect(duplicateRes.body.status).toBe(SUBSCRIBER_STATUS.CONFIRMED);
      expect(ctx.mailAdapter.getSentMessages().length).toBe(1);

      // 3. Update preferences using subscriber token
      const prefsRes = await request(server)
        .patch('/api/v1/newsletter/preferences')
        .send({
          token: unsubscribeToken,
          locale: CONTENT_LOCALE.EN,
          preferences: [
            { topic: NEWSLETTER_TOPIC.EVENTS_WEEKEND, enabled: false },
            { topic: NEWSLETTER_TOPIC.CONDITIONS_ALERTS, enabled: true },
          ],
        })
        .expect(200);

      expect(prefsRes.body.locale).toBe(CONTENT_LOCALE.EN);
      const prefMap = new Map(
        (prefsRes.body.preferences as Array<{ topic: string; enabled: boolean }>).map((p) => [
          p.topic,
          p.enabled,
        ]),
      );
      expect(prefMap.get(NEWSLETTER_TOPIC.WEEKLY_DIGEST)).toBe(true);
      expect(prefMap.get(NEWSLETTER_TOPIC.EVENTS_WEEKEND)).toBe(false);
      expect(prefMap.get(NEWSLETTER_TOPIC.CONDITIONS_ALERTS)).toBe(true);

      // 4. One-click unsubscribe via POST (RFC 8058) and idempotent GET replay
      const unsubPostRes = await request(server)
        .post('/api/v1/newsletter/unsubscribe')
        .send({ token: unsubscribeToken })
        .expect(200);
      expect(unsubPostRes.body.status).toBe(SUBSCRIBER_STATUS.UNSUBSCRIBED);
      expect(unsubPostRes.body.subscriber.unsubscribedAt).toBeTruthy();

      const unsubGetRes = await request(server)
        .get('/api/v1/newsletter/unsubscribe')
        .query({ token: unsubscribeToken })
        .expect(200);
      expect(unsubGetRes.body.status).toBe(SUBSCRIBER_STATUS.UNSUBSCRIBED);

      // Updating preferences while unsubscribed -> 409 Conflict
      await request(server)
        .patch('/api/v1/newsletter/preferences')
        .send({
          token: unsubscribeToken,
          preferences: [{ topic: NEWSLETTER_TOPIC.WEEKLY_DIGEST, enabled: true }],
        })
        .expect(409);

      // 5. Re-subscribing after unsubscribe triggers a fresh double opt-in email
      const resubRes = await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'reader@borsa.ro',
          locale: CONTENT_LOCALE.RO,
          consentSource: NEWSLETTER_CONSENT_SOURCE.EVENTS_PAGE,
          consentAccepted: true,
        })
        .expect(202);
      expect(resubRes.body.status).toBe(SUBSCRIBER_STATUS.PENDING_CONFIRMATION);
      expect(ctx.mailAdapter.getSentMessages().length).toBe(2);

      // Verify expired confirmation token returns 400
      const secondEmail = ctx.mailAdapter.getSentMessages()[1];
      const secondConfirmToken = extractTokenFromText(secondEmail?.text ?? '', 'confirm');
      await ctx.dataSource
        .getRepository(SubscriberEntity)
        .update(
          { email: 'reader@borsa.ro' },
          { confirmTokenExpiresAt: new Date(Date.now() - 60_000) },
        );

      await request(server)
        .post('/api/v1/newsletter/confirm')
        .send({ token: secondConfirmToken })
        .expect(400);

      // 6. RBAC on GET /api/v1/newsletter/subscribers
      await request(server).get('/api/v1/newsletter/subscribers').expect(401);

      const memberReg = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'member-news@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Member User',
        })
        .expect(201);

      await request(server)
        .get('/api/v1/newsletter/subscribers')
        .set('Authorization', `Bearer ${memberReg.body.tokens.accessToken as string}`)
        .expect(403);

      await ctx.dataSource
        .getRepository(UserEntity)
        .update({ id: memberReg.body.user.id as number }, { role: USER_ROLE.ADMIN });

      const adminLogin = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'member-news@borsa.ro', password: 'StrongPassword123!' })
        .expect(200);

      const listRes = await request(server)
        .get('/api/v1/newsletter/subscribers')
        .set('Authorization', `Bearer ${adminLogin.body.tokens.accessToken as string}`)
        .query({ status: SUBSCRIBER_STATUS.PENDING_CONFIRMATION })
        .expect(200);

      expect(listRes.body.meta.totalItems).toBe(1);
      expect(listRes.body.items[0].email).toBe('reader@borsa.ro');
      expect(listRes.body.items[0].confirmTokenHash).toBeUndefined();
      expect(listRes.body.items[0].unsubscribeTokenHash).toBeUndefined();
    } finally {
      await ctx.close();
    }
  });
});
