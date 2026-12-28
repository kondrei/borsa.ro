import {
  OAuthProviderParamSchema,
  OAuthProviderStatusResponseSchema,
  type OAuthProviderStatusResponse,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  createProblemResponse,
  extractRequestId,
  problemFromError,
} from '@/lib/auth';

export interface OAuthProviderRouteContext {
  params: Promise<{ provider: string }>;
}

export async function GET(
  request: NextRequest,
  context: OAuthProviderRouteContext,
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const instance = `/api/auth/oauth/${rawProvider}/status`;
  const requestId = extractRequestId(request);

  const parsedParam = OAuthProviderParamSchema.safeParse({ provider: rawProvider });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Unsupported OAuth provider.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const result = await apiFetch<OAuthProviderStatusResponse>(
      `/api/v1/auth/oauth/${parsedParam.data.provider}/status`,
      {
        method: 'GET',
        headers: buildBackendForwardHeaders(request),
        requestId,
        cache: 'no-store',
        schema: OAuthProviderStatusResponseSchema,
      },
    );

    return NextResponse.json(result.data, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
        'x-request-id': result.requestId,
      },
    });
  } catch (error: unknown) {
    return problemFromError(error, instance, requestId);
  }
}
