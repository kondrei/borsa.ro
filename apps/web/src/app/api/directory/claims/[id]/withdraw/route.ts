import {
  BusinessClaimResponseSchema,
  IdParamSchema,
  type BusinessClaimResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
} from '@/lib/auth';

export interface WithdrawClaimRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: WithdrawClaimRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/directory/claims/${rawId}/withdraw`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Claim identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<BusinessClaimResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/business-claims/${parsedParam.data.id}/withdraw`,
    instance,
    schema: BusinessClaimResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
