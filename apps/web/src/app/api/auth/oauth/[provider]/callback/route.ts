import {
  AuthResponseSchema,
  OAuthCallbackRequestSchema,
  OAuthProviderParamSchema,
  type AuthResponse,
} from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch, ApiProblemError } from '@/lib/api';
import {
  buildBackendForwardHeaders,
  createProblemResponse,
  enforceCsrf,
  extractRequestId,
  parseValidatedBody,
  problemFromError,
  setAuthCookies,
} from '@/lib/auth';

export interface OAuthCallbackRouteContext {
  params: Promise<{ provider: string }>;
}

export async function POST(
  request: NextRequest,
  context: OAuthCallbackRouteContext,
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const instance = `/api/auth/oauth/${rawProvider}/callback`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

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

  const parsedBody = await parseValidatedBody(
    request,
    OAuthCallbackRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const result = await apiFetch<AuthResponse>(
      `/api/v1/auth/oauth/${parsedParam.data.provider}/callback`,
      {
        method: 'POST',
        body: parsedBody.data,
        headers: buildBackendForwardHeaders(request),
        requestId,
        cache: 'no-store',
        schema: AuthResponseSchema,
      },
    );

    const response = NextResponse.json(
      { user: result.data.user },
      {
        status: result.status,
        headers: {
          'Cache-Control': 'no-store',
          'x-request-id': result.requestId,
        },
      },
    );
    setAuthCookies(response, result.data.tokens);
    return response;
  } catch (error: unknown) {
    const isSuspended = error instanceof ApiProblemError && error.status === 403;
    return problemFromError(error, instance, requestId, {
      clearCookies: isSuspended,
      authAction: isSuspended ? 'account_suspended' : undefined,
    });
  }
}
