import {
  IdParamSchema,
  TagResponseSchema,
  UpdateTagRequestSchema,
  type TagResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  DeleteContentResourceResponseSchema,
  type DeleteContentResourceResponse,
} from '@/lib/api/manage';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';
import { revalidatePublicRoutes } from '@/lib/manage/revalidate';

export interface ManageTagByIdRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: ManageTagByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/tags/${rawId}`;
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
      detail: 'Tag identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(request, UpdateTagRequestSchema, instance, requestId);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const response = await executeAuthenticatedBffCall<TagResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/tags/${parsedParam.data.id}`,
    instance,
    body: parsedBody.data,
    schema: TagResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('taxonomies');
  }
  return response;
}

export async function DELETE(
  request: NextRequest,
  context: ManageTagByIdRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/manage/tags/${rawId}`;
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
      detail: 'Tag identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const response = await executeAuthenticatedBffCall<DeleteContentResourceResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/tags/${parsedParam.data.id}`,
    instance,
    schema: DeleteContentResourceResponseSchema,
    clearCookiesOnForbidden: false,
  });

  if (response.ok) {
    revalidatePublicRoutes('taxonomies');
  }
  return response;
}
