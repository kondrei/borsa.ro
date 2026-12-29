import {
  OAuthLinkRequestSchema,
  OAuthProviderParamSchema,
  OAuthProviderStatusResponseSchema,
  type OAuthProviderStatusResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface OAuthLinkRouteContext {
  params: Promise<{ provider: string }>;
}

export async function POST(
  request: NextRequest,
  context: OAuthLinkRouteContext,
): Promise<NextResponse> {
  const { provider: rawProvider } = await context.params;
  const instance = `/api/auth/oauth/${rawProvider}/link`;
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

  const parsedBody = await parseValidatedBody(request, OAuthLinkRequestSchema, instance, requestId);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<OAuthProviderStatusResponse>(request, {
    method: 'POST',
    backendPath: `/api/v1/auth/oauth/${parsedParam.data.provider}/link`,
    instance,
    body: parsedBody.data,
    schema: OAuthProviderStatusResponseSchema,
  });
}
