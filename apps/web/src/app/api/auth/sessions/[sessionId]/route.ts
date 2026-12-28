import { LogoutResponseSchema, RevokeSessionParamSchema, type LogoutResponse } from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
} from '@/lib/auth';

export interface SessionRouteContext {
  params: Promise<{ sessionId: string }>;
}

export async function DELETE(
  request: NextRequest,
  context: SessionRouteContext,
): Promise<NextResponse> {
  const { sessionId: rawSessionId } = await context.params;
  const instance = `/api/auth/sessions/${rawSessionId}`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = RevokeSessionParamSchema.safeParse({ sessionId: rawSessionId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Session identifier must be a positive integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<LogoutResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/auth/sessions/${parsedParam.data.sessionId}`,
    instance,
    schema: LogoutResponseSchema,
  });
}
