import {
  VerifyEmailRequestSchema,
  VerifyEmailResponseSchema,
  type VerifyEmailResponse,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  enforceCsrf,
  extractRequestId,
  parseValidatedBody,
  problemFromError,
} from '@/lib/auth';

const INSTANCE = '/api/auth/verify-email';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    VerifyEmailRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const result = await apiFetch<VerifyEmailResponse>('/api/v1/auth/verify-email', {
      method: 'POST',
      body: parsedBody.data,
      headers: buildBackendForwardHeaders(request),
      requestId,
      cache: 'no-store',
      schema: VerifyEmailResponseSchema,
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
