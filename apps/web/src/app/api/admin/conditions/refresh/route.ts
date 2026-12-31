import {
  ConditionOverviewResponseSchema,
  RefreshConditionsRequestSchema,
  type ConditionOverviewResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/admin/conditions/refresh';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    RefreshConditionsRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<ConditionOverviewResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/conditions/refresh',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: ConditionOverviewResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
