import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import {
  BILLING_CURRENCY,
  BILLING_INTERVAL,
  PAYMENT_PROVIDER,
  PLAN_TARGET,
  SUBSCRIPTION_STATUS,
  USER_ROLE,
  WEBHOOK_EVENT_STATUS,
} from '@borsa/shared';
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
import { UserEntity } from '../../src/modules/auth/entities/user.entity.js';
import { PaymentWebhookEventEntity } from '../../src/modules/billing/entities/payment-webhook-event.entity.js';
import { AuditLogEntity } from '../../src/modules/moderation/entities/audit-log.entity.js';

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

async function registerUser(
  server: ReturnType<NestExpressApplication['getHttpServer']>,
  email: string,
  displayName: string,
): Promise<{ readonly accessToken: string; readonly userId: number }> {
  const response = await request(server)
    .post('/api/v1/auth/register')
    .send({
      email,
      password: 'StrongPassword123!',
      displayName,
    })
    .expect(201);

  return {
    accessToken: response.body.tokens.accessToken as string,
    userId: response.body.user.id as number,
  };
}

async function promoteAndLogin(
  server: ReturnType<NestExpressApplication['getHttpServer']>,
  dataSource: DataSource,
  email: string,
  role: (typeof USER_ROLE)[keyof typeof USER_ROLE],
): Promise<string> {
  await dataSource.getRepository(UserEntity).update({ email }, { role });
  const loginRes = await request(server)
    .post('/api/v1/auth/login')
    .send({ email, password: 'StrongPassword123!' })
    .expect(200);
  return loginRes.body.tokens.accessToken as string;
}

function signStripePayload(rawBody: string, secret: string): string {
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', secret).update(`${ts}.${rawBody}`, 'utf8').digest('hex');
  return `t=${ts},v1=${sig}`;
}

function signSimpleHmac(rawBody: string, secret: string): string {
  return createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
}

describe('Chapter 8 Billing Readiness (e2e)', () => {
  let container: StartedPostgreSqlContainer;
  let databaseUrl: string;
  let baseEnv: Record<string, string>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('borsa_billing_e2e')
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
      BILLING_ENABLED: 'false',
      BILLING_WEBHOOKS_ENABLED: 'false',
      BILLING_STRIPE_WEBHOOK_SECRET: 'whsec_e2e_stripe_secret',
      BILLING_NETOPIA_WEBHOOK_SECRET: 'whsec_e2e_netopia_secret',
      BILLING_EUPLATESC_WEBHOOK_SECRET: 'whsec_e2e_euplatesc_secret',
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

  it('gates public billing and webhook routes behind feature flags by default', async () => {
    const ctx = await createTestApp(baseEnv);

    try {
      const server = ctx.app.getHttpServer();

      await request(server).get('/api/v1/billing/plans').expect(404);

      await request(server)
        .post('/api/v1/billing/webhooks/stripe')
        .send({
          eventId: 'evt_disabled_1',
          eventType: 'checkout.session.completed',
          data: {},
        })
        .expect(404);

      // Admin billing routes require authentication & admin role even when public billing is off
      await request(server).get('/api/v1/admin/billing/plans').expect(401);

      const member = await registerUser(server, 'billing-member-off@borsa.ro', 'Member Off');
      await request(server)
        .get('/api/v1/admin/billing/plans')
        .set('Authorization', `Bearer ${member.accessToken}`)
        .expect(403);

      const adminToken = await promoteAndLogin(
        server,
        ctx.dataSource,
        'billing-member-off@borsa.ro',
        USER_ROLE.ADMIN,
      );

      await request(server)
        .get('/api/v1/admin/billing/plans')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    } finally {
      await ctx.close();
    }
  });

  it('supports plan management, subscriptions, ownership, signed idempotent webhooks, e-Factura export, and audit logs', async () => {
    const ctx = await createTestApp({
      ...baseEnv,
      BILLING_ENABLED: 'true',
      BILLING_WEBHOOKS_ENABLED: 'true',
    });

    try {
      const server = ctx.app.getHttpServer();

      await registerUser(server, 'billing-admin@borsa.ro', 'Billing Admin');
      const adminToken = await promoteAndLogin(
        server,
        ctx.dataSource,
        'billing-admin@borsa.ro',
        USER_ROLE.ADMIN,
      );
      const owner = await registerUser(server, 'billing-owner@borsa.ro', 'Business Owner');
      const otherMember = await registerUser(server, 'billing-other@borsa.ro', 'Other Member');

      // Unknown fields rejected with 400
      await request(server)
        .post('/api/v1/admin/billing/plans')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'featured_monthly',
          name: 'Featured Monthly',
          target: PLAN_TARGET.BUSINESS_FEATURED,
          interval: BILLING_INTERVAL.MONTH,
          amountMinor: 11900,
          unexpectedField: 'nope',
        })
        .expect(400);

      // Admin creates active plan
      const planRes = await request(server)
        .post('/api/v1/admin/billing/plans')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'featured_monthly',
          name: 'Promovare Afacere Lunar',
          target: PLAN_TARGET.BUSINESS_FEATURED,
          interval: BILLING_INTERVAL.MONTH,
          amountMinor: 11900,
          currency: BILLING_CURRENCY.RON,
          vatRateBps: 1900,
          isActive: true,
          providerPriceIds: { stripe: 'price_stub_1' },
          features: { featuredListing: true },
        })
        .expect(201);

      const planId = planRes.body.id as number;

      // Duplicate plan code returns 409
      await request(server)
        .post('/api/v1/admin/billing/plans')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'featured_monthly',
          name: 'Duplicate',
          target: PLAN_TARGET.BUSINESS_FEATURED,
          interval: BILLING_INTERVAL.MONTH,
          amountMinor: 11900,
        })
        .expect(409);

      // Public plans listing returns active plan
      const publicPlansRes = await request(server).get('/api/v1/billing/plans').expect(200);
      expect(publicPlansRes.body.items).toHaveLength(1);
      expect(publicPlansRes.body.items[0].code).toBe('featured_monthly');

      // Unauthenticated subscription creation returns 401
      await request(server).post('/api/v1/billing/subscriptions').send({ planId }).expect(401);

      // Authenticated member creates pending subscription
      const subRes = await request(server)
        .post('/api/v1/billing/subscriptions')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          planId,
          provider: PAYMENT_PROVIDER.STRIPE,
          billingDetails: {
            legalName: 'Cabana Rodnei SRL',
            cui: 'RO99887766',
            regCom: 'J24/456/2021',
            address: 'Str. Borsa 22',
            city: 'Borsa',
            county: 'Maramures',
            countryCode: 'RO',
            email: 'facturi@cabanarodnei.ro',
          },
        })
        .expect(201);

      const subscriptionId = subRes.body.id as number;
      expect(subRes.body.status).toBe(SUBSCRIPTION_STATUS.PENDING);
      expect(subRes.body.checkoutUrl).toContain('sub_stripe_stub_');

      // Ownership policy blocks another member with 403
      await request(server)
        .get(`/api/v1/billing/subscriptions/${subscriptionId}`)
        .set('Authorization', `Bearer ${otherMember.accessToken}`)
        .expect(403);

      await request(server)
        .get(`/api/v1/billing/subscriptions/${subscriptionId}/efactura`)
        .set('Authorization', `Bearer ${otherMember.accessToken}`)
        .expect(403);

      // Webhook with invalid signature returns 401
      const webhookBody = JSON.stringify({
        eventId: 'evt_stripe_activate_001',
        eventType: 'checkout.session.completed',
        data: {
          subscriptionId,
          providerSubscriptionId: subRes.body.providerSubscriptionId,
          currentPeriodStart: '2026-12-27T10:00:00.000Z',
          currentPeriodEnd: '2027-01-27T10:00:00.000Z',
        },
      });

      await request(server)
        .post('/api/v1/billing/webhooks/stripe')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', 't=123456,v1=invalid')
        .send(webhookBody)
        .expect(401);

      // Valid signed Stripe webhook activates subscription
      const validStripeSig = signStripePayload(webhookBody, 'whsec_e2e_stripe_secret');
      const firstWebhookRes = await request(server)
        .post('/api/v1/billing/webhooks/stripe')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', validStripeSig)
        .send(webhookBody)
        .expect(200);

      expect(firstWebhookRes.body).toEqual({
        received: true,
        duplicate: false,
        status: WEBHOOK_EVENT_STATUS.PROCESSED,
        provider: PAYMENT_PROVIDER.STRIPE,
        providerEventId: 'evt_stripe_activate_001',
      });

      // Duplicate webhook replay is idempotent (200 no-op)
      const replayWebhookRes = await request(server)
        .post('/api/v1/billing/webhooks/stripe')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', validStripeSig)
        .send(webhookBody)
        .expect(200);

      expect(replayWebhookRes.body).toEqual({
        received: true,
        duplicate: true,
        status: WEBHOOK_EVENT_STATUS.PROCESSED,
        provider: PAYMENT_PROVIDER.STRIPE,
        providerEventId: 'evt_stripe_activate_001',
      });

      const ledgerCount = await ctx.dataSource.getRepository(PaymentWebhookEventEntity).countBy({
        provider: PAYMENT_PROVIDER.STRIPE,
        providerEventId: 'evt_stripe_activate_001',
      });
      expect(ledgerCount).toBe(1);

      // Verify subscription is now active and e-Factura export works
      const activeSubRes = await request(server)
        .get(`/api/v1/billing/subscriptions/${subscriptionId}`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .expect(200);
      expect(activeSubRes.body.status).toBe(SUBSCRIPTION_STATUS.ACTIVE);

      const eFacturaRes = await request(server)
        .get(`/api/v1/billing/subscriptions/${subscriptionId}/efactura`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .expect(200);
      expect(eFacturaRes.body.standard).toBe('RO_CIUS_UBL_2_1');
      expect(eFacturaRes.body.totals).toEqual({
        netMinor: 10000,
        vatMinor: 1900,
        grossMinor: 11900,
      });

      // Netopia webhook signature check & processing (ignored when unknown subscription)
      const netopiaBody = JSON.stringify({
        eventId: 'evt_netopia_001',
        eventType: 'payment.confirmed',
        data: { providerSubscriptionId: 'sub_netopia_nonexistent' },
      });
      const netopiaSig = signSimpleHmac(netopiaBody, 'whsec_e2e_netopia_secret');
      const netopiaRes = await request(server)
        .post('/api/v1/billing/webhooks/netopia')
        .set('Content-Type', 'application/json')
        .set('x-netopia-signature', netopiaSig)
        .send(netopiaBody)
        .expect(200);
      expect(netopiaRes.body.status).toBe(WEBHOOK_EVENT_STATUS.IGNORED);

      // Immediate cancel transitions active -> canceled; second cancel returns 409
      const cancelRes = await request(server)
        .post(`/api/v1/billing/subscriptions/${subscriptionId}/cancel`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({ immediate: true, reason: 'Seasonal pause' })
        .expect(200);
      expect(cancelRes.body.status).toBe(SUBSCRIPTION_STATUS.CANCELED);

      await request(server)
        .post(`/api/v1/billing/subscriptions/${subscriptionId}/cancel`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({ immediate: true })
        .expect(409);

      // Verify audit_logs captured billing lifecycle events
      const auditLogs = await ctx.dataSource.getRepository(AuditLogEntity).find();
      const actions = auditLogs.map((entry) => entry.action);
      expect(actions).toContain(DOMAIN_EVENT.BILLING_PLAN_CREATED);
      expect(actions).toContain(DOMAIN_EVENT.BILLING_SUBSCRIPTION_CREATED);
      expect(actions).toContain(DOMAIN_EVENT.BILLING_WEBHOOK_PROCESSED);
      expect(actions).toContain(DOMAIN_EVENT.BILLING_SUBSCRIPTION_CANCELED);
    } finally {
      await ctx.close();
    }
  });
});
