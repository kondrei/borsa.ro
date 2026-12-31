import type { PlanResponse } from '@borsa/shared';
import { render, screen, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getBillingPlansRoute } from '@/app/api/billing/plans/route';
import { BillingStubPanel } from '@/components/features/dashboard';
import { ApiProblemError } from '@/lib/api';
import { getDashboardDictionary } from '@/lib/i18n';

const { fetchBillingPlansMock, fetchMyBillingSubscriptionsMock, notFoundMock } = vi.hoisted(() => ({
  fetchBillingPlansMock: vi.fn(),
  fetchMyBillingSubscriptionsMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({
  notFound: notFoundMock,
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    fetchBillingPlans: fetchBillingPlansMock,
    fetchMyBillingSubscriptions: fetchMyBillingSubscriptionsMock,
  };
});

const billingLabels = getDashboardDictionary('ro').billing;

const SAMPLE_PLAN: PlanResponse = {
  id: 1,
  code: 'business_featured_monthly',
  name: 'Promovare Afacere Lunar',
  description: 'Afișare prioritară în directorul Borșa.ro.',
  target: 'business_featured',
  interval: 'month',
  amountMinor: 9900,
  currency: 'RON',
  vatRateBps: 1900,
  isActive: true,
  providerPriceIds: {},
  features: { featuredListing: true },
  version: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('Feature-flagged Billing UI & BFF', () => {
  const originalFlag = process.env.NEXT_PUBLIC_BILLING_ENABLED;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_BILLING_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_BILLING_ENABLED = originalFlag;
    }
  });

  it('returns 404 from BFF and notFound() from page when NEXT_PUBLIC_BILLING_ENABLED is false', async () => {
    process.env.NEXT_PUBLIC_BILLING_ENABLED = 'false';

    const request = new NextRequest('http://localhost:3000/api/billing/plans');
    const response = await getBillingPlansRoute(request);
    expect(response.status).toBe(404);

    const { default: BillingDashboardPage } = await import('@/app/[locale]/dashboard/billing/page');
    await expect(
      BillingDashboardPage({ params: Promise.resolve({ locale: 'ro' }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalled();
  });

  it('renders plan cards and stub notice when enabled, and falls back gracefully on backend 404', async () => {
    fetchBillingPlansMock.mockResolvedValueOnce({
      items: [SAMPLE_PLAN],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    fetchMyBillingSubscriptionsMock.mockResolvedValueOnce({
      items: [],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    const { unmount } = render(<BillingStubPanel locale="ro" labels={billingLabels} />);

    await waitFor(() => {
      expect(screen.getByText('Promovare Afacere Lunar')).toBeInTheDocument();
      expect(screen.getByText(billingLabels.stubBannerTitle)).toBeInTheDocument();
    });

    unmount();

    // Backend 404 (BILLING_ENABLED=false on API)
    fetchBillingPlansMock.mockRejectedValueOnce(
      new ApiProblemError({
        type: 'https://borsa.ro/problems/not-found',
        title: 'Not Found',
        status: 404,
        detail: 'Billing is disabled.',
        instance: '/api/billing/plans',
        requestId: 'req-billing-404',
        timestamp: '2026-12-31T12:00:00.000Z',
      }),
    );
    fetchMyBillingSubscriptionsMock.mockResolvedValueOnce({
      items: [],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    render(<BillingStubPanel locale="ro" labels={billingLabels} />);

    await waitFor(() => {
      expect(screen.getByText(billingLabels.unavailableTitle)).toBeInTheDocument();
    });
  });
});
