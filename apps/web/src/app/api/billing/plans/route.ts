import type { PaginatedResult, PlanResponse } from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch, PaginatedPlansResponseSchema } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  createProblemResponse,
  extractRequestId,
  problemFromError,
} from '@/lib/auth';
import { isBillingEnabled } from '@/lib/config';

const INSTANCE = '/api/billing/plans';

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

  try {
    const result = await apiFetch<PaginatedResult<PlanResponse>>('/api/v1/billing/plans', {
      method: 'GET',
      headers: buildBackendForwardHeaders(request),
      requestId,
      cache: 'no-store',
      schema: PaginatedPlansResponseSchema,
    });
    return NextResponse.json(result.data, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
        'x-request-id': result.requestId,
      },
    });
  } catch (error: unknown) {
    return problemFromError(error, INSTANCE, requestId);
  }
}
