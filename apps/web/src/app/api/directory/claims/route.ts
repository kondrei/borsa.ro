import {
  BusinessClaimResponseSchema,
  CreateBusinessClaimRequestSchema,
  type BusinessClaimResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/directory/claims';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateBusinessClaimRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<BusinessClaimResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/business-claims',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: BusinessClaimResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
