import {
  CommunityPostDetailResponseSchema,
  DeleteCommunityPostResponseSchema,
  IdParamSchema,
  UpdateCommunityPostRequestSchema,
  type CommunityPostDetailResponse,
  type DeleteCommunityPostResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface CommunityPostByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: CommunityPostByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/community/posts/${rawId}`;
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
    UpdateCommunityPostRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<CommunityPostDetailResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/community/posts/${parsedParam.data.id}`,
    instance,
    body: parsedBody.data,
    schema: CommunityPostDetailResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function DELETE(
  request: NextRequest,
  context: CommunityPostByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/community/posts/${rawId}`;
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

  return executeAuthenticatedBffCall<DeleteCommunityPostResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/community/posts/${parsedParam.data.id}`,
    instance,
    schema: DeleteCommunityPostResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
