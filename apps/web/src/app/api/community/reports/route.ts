import {
  AbuseReportResponseSchema,
  CreateAbuseReportRequestSchema,
  type AbuseReportResponse,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
  problemFromError,
  readAuthCookiesFromRequest,
} from '@/lib/auth';

const INSTANCE = '/api/community/reports';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const csrfRejection = enforceCsrf(request, INSTANCE, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateAbuseReportRequestSchema,
    INSTANCE,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const { accessToken, refreshToken } = readAuthCookiesFromRequest(request);
  if (accessToken || refreshToken) {
    return executeAuthenticatedBffCall<AbuseReportResponse>(request, {
      method: 'POST',
      backendPath: '/api/v1/moderation/reports',
      instance: INSTANCE,
      body: parsedBody.data,
      schema: AbuseReportResponseSchema,
      clearCookiesOnForbidden: false,
    });
  }

  try {
    const result = await apiFetch<AbuseReportResponse>('/api/v1/moderation/reports', {
      method: 'POST',
      body: parsedBody.data,
      headers: buildBackendForwardHeaders(request),
      requestId,
      cache: 'no-store',
      schema: AbuseReportResponseSchema,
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
