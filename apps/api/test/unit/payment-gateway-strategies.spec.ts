import { createHmac } from 'node:crypto';
import { PAYMENT_PROVIDER, SUBSCRIPTION_STATUS } from '@borsa/shared';
import { describe, expect, it } from 'vitest';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnv } from '../../src/core/config/env.schema.js';
import { EuPlatescGatewayStrategy } from '../../src/modules/billing/strategies/euplatesc-gateway.strategy.js';
import { NetopiaGatewayStrategy } from '../../src/modules/billing/strategies/netopia-gateway.strategy.js';
import { StripeGatewayStrategy } from '../../src/modules/billing/strategies/stripe-gateway.strategy.js';

function createConfig(overrides: Record<string, string> = {}): AppConfigService {
  const env = parseEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://borsa:pw@localhost:5432/borsa_test',
    CORS_ORIGINS: 'http://localhost:3000',
    JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-chars-0001',
    JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-chars-0002',
    BILLING_STRIPE_WEBHOOK_SECRET: 'whsec_stripe_test_secret',
    BILLING_NETOPIA_WEBHOOK_SECRET: 'whsec_netopia_test_secret',
    BILLING_EUPLATESC_WEBHOOK_SECRET: 'whsec_euplatesc_test_secret',
    BILLING_WEBHOOK_TOLERANCE_SECONDS: '300',
    ...overrides,
  });
  return new AppConfigService(env);
}

describe('PaymentGatewayPort strategies', () => {
  it('verifies valid Stripe HMAC-SHA256 signatures and rejects invalid or expired ones', () => {
    const strategy = new StripeGatewayStrategy(createConfig());
    const rawBody = Buffer.from(JSON.stringify({ eventId: 'evt_1' }), 'utf8');
    const now = new Date('2026-12-27T12:00:00.000Z');
    const ts = Math.floor(now.getTime() / 1000);
    const validSig = createHmac('sha256', 'whsec_stripe_test_secret')
      .update(`${ts}.${rawBody.toString('utf8')}`, 'utf8')
      .digest('hex');

    expect(
      strategy.verifyWebhookSignature({
        rawBody,
        headers: { 'stripe-signature': `t=${ts},v1=${validSig}` },
        now,
      }),
    ).toEqual({ valid: true });

    expect(
      strategy.verifyWebhookSignature({
        rawBody,
        headers: { 'stripe-signature': `t=${ts},v1=${'0'.repeat(64)}` },
        now,
      }).valid,
    ).toBe(false);

    const oldTs = ts - 600;
    const oldSig = createHmac('sha256', 'whsec_stripe_test_secret')
      .update(`${oldTs}.${rawBody.toString('utf8')}`, 'utf8')
      .digest('hex');

    expect(
      strategy.verifyWebhookSignature({
        rawBody,
        headers: { 'stripe-signature': `t=${oldTs},v1=${oldSig}` },
        now,
      }).valid,
    ).toBe(false);
  });

  it('verifies Netopia and EuPlatesc HMAC-SHA256 signatures', () => {
    const config = createConfig();
    const netopia = new NetopiaGatewayStrategy(config);
    const euplatesc = new EuPlatescGatewayStrategy(config);
    const rawBody = Buffer.from('{"eventId":"evt_ro_1"}', 'utf8');

    const netopiaSig = createHmac('sha256', 'whsec_netopia_test_secret')
      .update(rawBody)
      .digest('hex');
    expect(
      netopia.verifyWebhookSignature({
        rawBody,
        headers: { 'x-netopia-signature': netopiaSig },
      }),
    ).toEqual({ valid: true });

    expect(
      netopia.verifyWebhookSignature({
        rawBody,
        headers: {},
      }).valid,
    ).toBe(false);

    const euplatescSig = createHmac('sha256', 'whsec_euplatesc_test_secret')
      .update(rawBody)
      .digest('hex');
    expect(
      euplatesc.verifyWebhookSignature({
        rawBody,
        headers: { 'x-euplatesc-signature': euplatescSig },
      }),
    ).toEqual({ valid: true });
  });

  it('rejects signatures when secret is empty and parses provider events', () => {
    const strategy = new StripeGatewayStrategy(createConfig({ BILLING_STRIPE_WEBHOOK_SECRET: '' }));
    const rawBody = Buffer.from('{}', 'utf8');
    expect(
      strategy.verifyWebhookSignature({
        rawBody,
        headers: { 'stripe-signature': 't=123,v1=abc' },
      }).valid,
    ).toBe(false);

    const parsed = strategy.parseWebhookEvent({
      eventId: 'evt_stripe_100',
      eventType: 'checkout.session.completed',
      data: {
        subscriptionId: 42,
        providerSubscriptionId: 'sub_stripe_stub_42',
      },
    });
    expect(parsed.provider).toBe(PAYMENT_PROVIDER.STRIPE);
    expect(parsed.nextStatus).toBe(SUBSCRIPTION_STATUS.ACTIVE);
    expect(parsed.subscriptionId).toBe(42);
  });
});
