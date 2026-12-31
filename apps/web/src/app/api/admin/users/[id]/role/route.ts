import {
  IdParamSchema,
  UpdateUserRoleRequestSchema,
  UpdateUserRoleResponseSchema,
  type UpdateUserRoleResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface AdminUserRoleRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: AdminUserRoleRouteContext,
): Promise<NextResponse> {
  const { id: rawId } = await context.params;
  const instance = `/api/admin/users/${rawId}/role`;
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
      detail: 'User identifier must be a positive 32-bit integer.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    UpdateUserRoleRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<UpdateUserRoleResponse>(request, {
    method: 'PATCH',
    backendPath: `/api/v1/admin/users/${parsedParam.data.id}/role`,
    instance,
    body: parsedBody.data,
    schema: UpdateUserRoleResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
