import {
  BusinessClaimResponseSchema,
  IdParamSchema,
  ReviewBusinessClaimRequestSchema,
  type BusinessClaimResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface ReviewBusinessClaimRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: ReviewBusinessClaimRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/moderation/claims/${rawId}/review`;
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
      detail: 'Business claim identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    ReviewBusinessClaimRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<BusinessClaimResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/business-claims/${parsedParam.data.id}/review`,
    instance,
    body: parsedBody.data,
    schema: BusinessClaimResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
