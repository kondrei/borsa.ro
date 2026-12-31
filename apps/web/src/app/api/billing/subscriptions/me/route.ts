import type { PaginatedResult, SubscriptionResponse } from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedSubscriptionsResponseSchema } from '@/lib/api';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';
import { isBillingEnabled } from '@/lib/config';

const INSTANCE = '/api/billing/subscriptions/me';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  if (!isBillingEnabled()) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/not-found',
      title: 'Not Found',
      status: 404,
      detail: 'Billing feature is disabled.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<SubscriptionResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/billing/subscriptions/me',
    instance: INSTANCE,
    schema: PaginatedSubscriptionsResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
