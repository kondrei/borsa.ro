import {
  CreateModerationDecisionRequestSchema,
  IdParamSchema,
  ModerationDecisionResponseSchema,
  type ModerationDecisionResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { ModerationDecisionListResponseSchema } from '@/lib/api';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface PostDecisionsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: PostDecisionsRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/moderation/posts/${rawId}/decisions`;
  const requestId = extractRequestId(request);

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Community post identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<ModerationDecisionResponse[]>(request, {
    method: 'GET',
    backendPath: `/api/v1/moderation/posts/${parsedParam.data.id}/decisions`,
    instance,
    schema: ModerationDecisionListResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function POST(
  request: NextRequest,
  context: PostDecisionsRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/moderation/posts/${rawId}/decisions`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = IdParamSchema.safeParse({ id: rawId });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Community post identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    CreateModerationDecisionRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<ModerationDecisionResponse>(request, {
    method: 'POST',
    backendPath: `/api/v1/moderation/posts/${parsedParam.data.id}/decisions`,
    instance,
    body: parsedBody.data,
    schema: ModerationDecisionResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
