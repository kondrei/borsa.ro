import {
  BILLING_CURRENCY,
  BILLING_INTERVAL,
  PAYMENT_PROVIDER,
  PLAN_TARGET,
  SUBSCRIPTION_STATUS,
} from '@borsa/shared';
import { describe, expect, it } from 'vitest';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnv } from '../../src/core/config/env.schema.js';
import { EFacturaMapper } from '../../src/modules/billing/efactura.mapper.js';
import type { PlanEntity } from '../../src/modules/billing/entities/plan.entity.js';
import type { SubscriptionEntity } from '../../src/modules/billing/entities/subscription.entity.js';

function createConfig(): AppConfigService {
  const env = parseEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://borsa:pw@localhost:5432/borsa_test',
    CORS_ORIGINS: 'http://localhost:3000',
    JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-chars-0001',
    JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-chars-0002',
    BILLING_SUPPLIER_NAME: 'Borsa.ro Digital SRL',
    BILLING_SUPPLIER_CUI: 'RO12345678',
  });
  return new AppConfigService(env);
}

describe('EFacturaMapper', () => {
  it('builds a RO_CIUS_UBL_2_1 payload with accurate VAT breakdown and customer fiscal details', () => {
    const mapper = new EFacturaMapper(createConfig());

    const plan = {
      id: 1,
      code: 'featured_business_monthly',
      name: 'Promovare Afacere Lunar',
      description: null,
      target: PLAN_TARGET.BUSINESS_FEATURED,
      interval: BILLING_INTERVAL.MONTH,
      amountMinor: 11900,
      currency: BILLING_CURRENCY.RON,
      vatRateBps: 1900,
      isActive: true,
      providerPriceIds: {},
      features: { featuredListing: true },
      version: 1,
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
      updatedAt: new Date('2026-12-01T10:00:00.000Z'),
      deletedAt: null,
    } satisfies PlanEntity;

    const subscription = {
      id: 7,
      userId: 3,
      planId: 1,
      businessListingId: null,
      provider: PAYMENT_PROVIDER.STRIPE,
      providerCustomerId: 'cus_stub_3',
      providerSubscriptionId: 'sub_stripe_stub_7',
      checkoutUrl: 'https://borsa.ro/billing/checkout/stripe/sub_stripe_stub_7',
      status: SUBSCRIPTION_STATUS.ACTIVE,
      currentPeriodStart: new Date('2026-12-10T08:00:00.000Z'),
      currentPeriodEnd: new Date('2027-01-10T08:00:00.000Z'),
      cancelAtPeriodEnd: false,
      canceledAt: null,
      billingDetails: {
        legalName: 'Pensiunea Pietrosul SRL',
        cui: 'RO87654321',
        regCom: 'J24/123/2020',
        address: 'Str. Victoriei 10',
        city: 'Borsa',
        county: 'Maramures',
        countryCode: 'RO',
        email: 'office@pietrosul.ro',
      },
      version: 2,
      createdAt: new Date('2026-12-10T08:00:00.000Z'),
      updatedAt: new Date('2026-12-10T08:00:00.000Z'),
      deletedAt: null,
    } satisfies SubscriptionEntity;

    const payload = mapper.toEFacturaPayload(subscription, plan, {
      displayName: 'Fallback User',
      email: 'fallback@borsa.ro',
    });

    expect(payload.standard).toBe('RO_CIUS_UBL_2_1');
    expect(payload.invoiceNumber).toBe('BRS-2026-000007');
    expect(payload.issueDate).toBe('2026-12-10');
    expect(payload.dueDate).toBe('2026-12-25');
    expect(payload.supplier.cui).toBe('RO12345678');
    expect(payload.customer.legalName).toBe('Pensiunea Pietrosul SRL');
    expect(payload.customer.cui).toBe('RO87654321');
    expect(payload.totals).toEqual({
      netMinor: 10000,
      vatMinor: 1900,
      grossMinor: 11900,
    });
    expect(payload.lines[0]?.vatRatePercent).toBe(19);
  });
});
