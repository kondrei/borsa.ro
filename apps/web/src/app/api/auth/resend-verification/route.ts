import { ResendVerificationResponseSchema, type ResendVerificationResponse } from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { enforceCsrf, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/auth/resend-verification';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  return executeAuthenticatedBffCall<ResendVerificationResponse>(request, {
    method: 'POST',
    backendPath: '/api/v1/auth/resend-verification',
    instance: INSTANCE,
    schema: ResendVerificationResponseSchema,
  });
}
