import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import {
  BILLING_CURRENCY,
  BILLING_INTERVAL,
  BUSINESS_TYPE,
  COMMUNITY_POST_KIND,
  NEWSLETTER_CONSENT_SOURCE,
  PAYMENT_PROVIDER,
  PLAN_TARGET,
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
import {
  MAIL_PROVIDER_PORT,
  type MailProviderPort,
} from '../../src/common/ports/mail-provider.port.js';
import {
  MEDIA_STORAGE_PORT,
  type MediaStoragePort,
} from '../../src/common/ports/media-storage.port.js';
import { buildDataSourceOptions } from '../../src/core/database/data-source.options.js';
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';
import { PaymentWebhookEventEntity } from '../../src/modules/billing/entities/payment-webhook-event.entity.js';
import { MediaAssetEntity } from '../../src/modules/media/entities/media-asset.entity.js';
import { LocalMockMailProviderAdapter } from '../../src/modules/newsletter/adapters/local-mock-mail-provider.adapter.js';

function signStripeWebhook(rawBody: string, secret: string, timestamp: number): string {
  const sig = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  return `t=${timestamp},v1=${sig}`;
}

async function createHardeningApp(
  envOverrides: Record<string, string>,
  overrides?: {
    readonly mailProvider?: MailProviderPort;
    readonly mediaStorage?: MediaStoragePort;
  },
) {
  const previousEnv: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(envOverrides)) {
    previousEnv[key] = process.env[key];
    process.env[key] = value;
  }

  try {
    let builder = Test.createTestingModule({
      imports: [AppModule],
    });
    if (overrides?.mailProvider) {
      builder = builder.overrideProvider(MAIL_PROVIDER_PORT).useValue(overrides.mailProvider);
    }
    if (overrides?.mediaStorage) {
      builder = builder.overrideProvider(MEDIA_STORAGE_PORT).useValue(overrides.mediaStorage);
    }

    const moduleRef = await builder.compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();

    return {
      app,
      moduleRef,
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

describe('Backend Hardening & Readiness Gate (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_hardening_e2e')
      .withUsername('borsa')
      .withPassword('borsa_hardening_pass')
      .start();

    databaseUrl = container.getConnectionUri();
    baseEnv = {
      NODE_ENV: 'test',
      PORT: '3001',
      DATABASE_URL: databaseUrl,
      DB_SSL: 'false',
      DB_POOL_MAX: '10',
      CORS_ORIGINS: 'https://borsa.ro,http://localhost:3000',
      TRUST_PROXY: 'false',
      LOG_LEVEL: 'silent',
      REQUEST_TIMEOUT_MS: '15000',
      THROTTLE_DEFAULT_TTL_MS: '60000',
      THROTTLE_DEFAULT_LIMIT: '120',
      THROTTLE_PUBLIC_TTL_MS: '60000',
      THROTTLE_PUBLIC_LIMIT: '60',
      THROTTLE_AUTH_TTL_MS: '60000',
      THROTTLE_AUTH_LIMIT: '30',
      JWT_ACCESS_SECRET: 'hardening-access-secret-minimum-32-chars',
      JWT_REFRESH_SECRET: 'hardening-refresh-secret-minimum-32-chars',
      JWT_ISSUER: 'borsa.ro',
      JWT_AUDIENCE: 'borsa.ro-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '604800',
      COMMUNITY_MONTHLY_SMALL_AD_LIMIT: '2',
      BILLING_ENABLED: 'true',
      BILLING_WEBHOOKS_ENABLED: 'true',
      BILLING_STRIPE_WEBHOOK_SECRET: 'whsec_hardening_stripe_secret_key_123',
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
  });

  afterAll(async () => {
    if (container) {
      await container.stop();
    }
  });

  it('rejects oversized bodies (413), malformed JSON (400), enforces CORS, and disables /api/docs in test', async () => {
    const instance = await createHardeningApp(baseEnv);
    try {
      const server = instance.app.getHttpServer();

      // /api/docs and /api/docs-json must be 404 in test
      await request(server).get('/api/docs').expect(404);
      await request(server).get('/api/docs-json').expect(404);

      // Oversized JSON payload (> 100kb) -> 413 RFC 9457
      const oversizedPayload = {
        email: 'oversized@borsa.ro',
        password: 'StrongPassword123!',
        displayName: 'A'.repeat(120 * 1024),
      };
      const tooLargeRes = await request(server)
        .post('/api/v1/auth/register')
        .send(oversizedPayload)
        .expect(413);
      expect(tooLargeRes.headers['content-type']).toContain('application/problem+json');
      expect(tooLargeRes.headers['x-request-id']).toBeTruthy();
      expect(tooLargeRes.body).toMatchObject({
        type: 'https://api.borsa.ro/problems/payload-too-large',
        status: 413,
      });

      // Malformed JSON -> 400 RFC 9457
      const malformedRes = await request(server)
        .post('/api/v1/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "broken"')
        .expect(400);
      expect(malformedRes.headers['content-type']).toContain('application/problem+json');
      expect(malformedRes.body).toMatchObject({
        type: 'https://api.borsa.ro/problems/bad-request',
        status: 400,
      });

      // CORS: allowed origin gets ACAO header; disallowed origin does not
      const allowedCors = await request(server)
        .get('/api/v1/health')
        .set('Origin', 'https://borsa.ro')
        .expect(200);
      expect(allowedCors.headers['access-control-allow-origin']).toBe('https://borsa.ro');
      expect(allowedCors.headers['access-control-expose-headers']).toContain('x-request-id');

      const blockedCors = await request(server)
        .get('/api/v1/health')
        .set('Origin', 'https://evil.example')
        .expect(200);
      expect(blockedCors.headers['access-control-allow-origin']).toBeUndefined();
    } finally {
      await instance.close();
    }
  });

  it('scopes auth/public throttlers properly and returns 429 on public-write bursts', async () => {
    const instance = await createHardeningApp({
      ...baseEnv,
      THROTTLE_AUTH_LIMIT: '2',
      THROTTLE_PUBLIC_LIMIT: '4',
      THROTTLE_DEFAULT_LIMIT: '10',
    });

    try {
      const server = instance.app.getHttpServer();

      // GET /api/v1/health must NOT be capped by THROTTLE_AUTH_LIMIT=2
      await request(server).get('/api/v1/health').expect(200);
      await request(server).get('/api/v1/health').expect(200);
      await request(server).get('/api/v1/health').expect(200);
      await request(server).get('/api/v1/health').expect(200);

      // Public-write endpoint hits THROTTLE_PUBLIC_LIMIT=4 on 5th request -> 429 RFC 9457
      for (let i = 1; i <= 4; i += 1) {
        await request(server)
          .post('/api/v1/newsletter/subscribe')
          .send({
            email: `throttle-probe-${i}@borsa.ro`,
            locale: 'ro',
            consentAccepted: true,
            consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
          })
          .expect(202);
      }

      const throttled = await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'throttle-probe-5@borsa.ro',
          locale: 'ro',
          consentAccepted: true,
          consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
        })
        .expect(429);
      expect(throttled.headers['content-type']).toContain('application/problem+json');
      expect(throttled.body).toMatchObject({
        type: 'https://api.borsa.ro/problems/too-many-requests',
        status: 429,
      });
    } finally {
      await instance.close();
    }
  });

  it('handles concurrent duplicate submits cleanly (quotas, claims, double opt-in, webhook replays)', async () => {
    const instance = await createHardeningApp(baseEnv);
    try {
      const server = instance.app.getHttpServer();
      const dataSource = instance.dataSource;

      // Create member + admin
      const memberReg = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'concurrency-member@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Concurrency Member',
        })
        .expect(201);
      const memberToken = memberReg.body.tokens.accessToken as string;

      await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'concurrency-admin@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Concurrency Admin',
        })
        .expect(201);
      await dataSource
        .getRepository(UserEntity)
        .update({ email: 'concurrency-admin@borsa.ro' }, { role: USER_ROLE.ADMIN });
      const adminLogin = await request(server)
        .post('/api/v1/auth/login')
        .send({ email: 'concurrency-admin@borsa.ro', password: 'StrongPassword123!' })
        .expect(200);
      const adminToken = adminLogin.body.tokens.accessToken as string;

      // 1. Concurrent small-ad quota (4 parallel requests, monthly limit = 2)
      const adPayloads = [1, 2, 3, 4].map((idx) => ({
        kind: COMMUNITY_POST_KIND.SMALL_AD,
        title: `Concurrent Small Ad #${idx}`,
        body: 'Testing concurrent monthly quota serialization in Europe/Bucharest.',
        priceRon: 100 + idx,
        locationLabel: 'Borșa Centru',
      }));
      const adResponses = await Promise.all(
        adPayloads.map((payload) =>
          request(server)
            .post('/api/v1/community/posts')
            .set('Authorization', `Bearer ${memberToken}`)
            .send(payload),
        ),
      );
      const adStatuses = adResponses.map((r) => r.status).sort((a, b) => a - b);
      expect(adStatuses).toEqual([201, 201, 422, 422]);

      // 2. Concurrent duplicate business claims (3 parallel requests for same listing)
      const listingRes = await request(server)
        .post('/api/v1/businesses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          slug: 'pensiunea-concurrence-test',
          businessType: BUSINESS_TYPE.ACCOMMODATION,
          address: 'Str. Libertatii 42, Borsa',
          translations: [
            {
              locale: 'ro',
              name: 'Pensiunea Concurrence',
              description: 'Pensiune pentru testare concurenta.',
            },
          ],
        })
        .expect(201);
      const listingId = listingRes.body.id as number;

      const claimResponses = await Promise.all(
        [1, 2, 3].map(() =>
          request(server)
            .post('/api/v1/business-claims')
            .set('Authorization', `Bearer ${memberToken}`)
            .send({
              businessListingId: listingId,
              evidenceNote: 'Sunt proprietarul pensiunii, CUI RO12345678.',
            }),
        ),
      );
      const claimStatuses = claimResponses.map((r) => r.status).sort((a, b) => a - b);
      expect(claimStatuses).toEqual([201, 409, 409]);

      // 3. Concurrent double opt-in newsletter confirm (3 parallel requests with same token)
      const mailAdapter = instance.moduleRef.get(LocalMockMailProviderAdapter);
      mailAdapter.clearSentMessages();
      await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'concurrent-sub@borsa.ro',
          locale: 'ro',
          consentAccepted: true,
          consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
        })
        .expect(202);

      const sent = mailAdapter.getSentMessages();
      const lastMsg = sent[sent.length - 1];
      expect(lastMsg).toBeDefined();
      const tokenMatch = lastMsg?.text.match(/token=([a-f0-9]+)/i);
      const confirmToken = tokenMatch?.[1];
      expect(confirmToken).toBeTruthy();

      const confirmResponses = await Promise.all(
        [1, 2, 3].map(() =>
          request(server).post('/api/v1/newsletter/confirm').send({ token: confirmToken }),
        ),
      );
      const confirmStatuses = confirmResponses.map((r) => r.status).sort((a, b) => a - b);
      expect(confirmStatuses).toEqual([200, 404, 404]);

      // 4. Concurrent billing webhook replays (3 parallel signed webhooks with same providerEventId)
      const planRes = await request(server)
        .post('/api/v1/admin/billing/plans')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'hardening_pro_monthly',
          name: 'Hardening Pro',
          description: 'Plan for concurrent webhook replay test',
          target: PLAN_TARGET.BUSINESS_FEATURED,
          interval: BILLING_INTERVAL.MONTH,
          amountMinor: 9900,
          currency: BILLING_CURRENCY.RON,
          isActive: true,
        })
        .expect(201);

      const subRes = await request(server)
        .post('/api/v1/billing/subscriptions')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          planId: planRes.body.id as number,
          provider: PAYMENT_PROVIDER.STRIPE,
        })
        .expect(201);
      const subscriptionId = subRes.body.id as number;

      const webhookPayload = {
        eventId: 'evt_concurrent_replay_001',
        eventType: 'subscription.activated',
        data: {
          subscriptionId,
          providerSubscriptionId: 'sub_stripe_concurrent_001',
        },
      };
      const rawBody = JSON.stringify(webhookPayload);
      const signature = signStripeWebhook(
        rawBody,
        'whsec_hardening_stripe_secret_key_123',
        Math.floor(Date.now() / 1000),
      );

      const webhookResponses = await Promise.all(
        [1, 2, 3].map(() =>
          request(server)
            .post('/api/v1/billing/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .set('stripe-signature', signature)
            .send(rawBody),
        ),
      );
      expect(webhookResponses.map((r) => r.status)).toEqual([200, 200, 200]);
      const duplicateFlags = webhookResponses
        .map((r) => r.body.duplicate as boolean)
        .sort((a, b) => Number(a) - Number(b));
      expect(duplicateFlags).toEqual([false, true, true]);

      const ledgerCount = await dataSource.getRepository(PaymentWebhookEventEntity).countBy({
        provider: PAYMENT_PROVIDER.STRIPE,
        providerEventId: 'evt_concurrent_replay_001',
      });
      expect(ledgerCount).toBe(1);

      // Invalid webhook signature -> 401 RFC 9457
      const invalidSigRes = await request(server)
        .post('/api/v1/billing/webhooks/stripe')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', 't=1700000000,v1=deadbeef')
        .send(rawBody)
        .expect(401);
      expect(invalidSigRes.headers['content-type']).toContain('application/problem+json');
    } finally {
      await instance.close();
    }
  });

  it('handles upstream mail and storage outages cleanly without leaking internals or orphan records', async () => {
    const failingMail: MailProviderPort = {
      sendMail: async () => {
        throw new Error('SMTP connection refused: secret-smtp-pass-123');
      },
    };
    const failingStorage: MediaStoragePort = {
      createPresignedUpload: async () => {
        throw new Error('S3 upstream timeout: secret-aws-key-456');
      },
      deleteObject: async () => {
        throw new Error('S3 delete error');
      },
    };

    const instance = await createHardeningApp(baseEnv, {
      mailProvider: failingMail,
      mediaStorage: failingStorage,
    });
    try {
      const server = instance.app.getHttpServer();

      const regRes = await request(server)
        .post('/api/v1/auth/register')
        .send({
          email: 'outage-user@borsa.ro',
          password: 'StrongPassword123!',
          displayName: 'Outage User',
        })
        .expect(201);
      const token = regRes.body.tokens.accessToken as string;

      // Mail outage returns 500 RFC 9457 without leaking internal secret message
      const mailRes = await request(server)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: 'mail-outage@borsa.ro',
          locale: 'ro',
          consentAccepted: true,
          consentSource: NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
        })
        .expect(500);
      expect(mailRes.headers['content-type']).toContain('application/problem+json');
      expect(mailRes.body.detail).toBe('An unexpected error occurred.');
      expect(JSON.stringify(mailRes.body)).not.toContain('secret-smtp-pass-123');

      // Storage outage returns 500 RFC 9457 and creates ZERO orphan MediaAsset rows
      const beforeCount = await instance.dataSource.getRepository(MediaAssetEntity).count();
      const storageRes = await request(server)
        .post('/api/v1/media/presign')
        .set('Authorization', `Bearer ${token}`)
        .send({
          filename: 'photo.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 2048,
        })
        .expect(500);
      expect(storageRes.headers['content-type']).toContain('application/problem+json');
      expect(storageRes.body.detail).toBe('An unexpected error occurred.');
      expect(JSON.stringify(storageRes.body)).not.toContain('secret-aws-key-456');

      const afterCount = await instance.dataSource.getRepository(MediaAssetEntity).count();
      expect(afterCount).toBe(beforeCount);
    } finally {
      await instance.close();
    }
  });
});
