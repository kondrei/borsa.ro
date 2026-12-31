import {
  CreateAdminInvitationRequestSchema,
  CreateAdminInvitationResponseSchema,
  type CreateAdminInvitationResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

const INSTANCE = '/api/admin/invitations';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateAdminInvitationRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<CreateAdminInvitationResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/admin/invitations',
    instance: INSTANCE,
    body: parsedBody.data,
    schema: CreateAdminInvitationResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
