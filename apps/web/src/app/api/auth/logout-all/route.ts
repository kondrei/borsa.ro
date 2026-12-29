import { LogoutResponseSchema, type LogoutResponse } from '@borsa/shared';
import { type NextRequest, type NextResponse } from 'next/server';
import {
  clearAuthCookies,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
} from '@/lib/auth';

const INSTANCE = '/api/auth/logout-all';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const response = await executeAuthenticatedBffCall<LogoutResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/auth/logout-all',
    instance: INSTANCE,
    schema: LogoutResponseSchema,
  });

  clearAuthCookies(response);
  return response;
}
