import {
  ConditionKindParamSchema,
  ConditionSnapshotResponseSchema,
  OverrideConditionRequestSchema,
  type ConditionSnapshotResponse,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import {
  createProblemResponse,
  enforceCsrf,
  executeAuthenticatedBffCall,
  extractRequestId,
  parseValidatedBody,
} from '@/lib/auth';

export interface AdminConditionOverrideRouteContext {
  params: Promise<{ kind: string }>;
}

export async function PUT(
  request: NextRequest,
  context: AdminConditionOverrideRouteContext,
): Promise<NextResponse> {
  const { kind: rawKind } = await context.params;
  const instance = `/api/admin/conditions/${rawKind}/override`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = ConditionKindParamSchema.safeParse({ kind: rawKind });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Condition kind must be one of weather, snow, or road_prislop.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  const parsedBody = await parseValidatedBody(
    request,
    OverrideConditionRequestSchema,
    instance,
    requestId,
  );
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  return executeAuthenticatedBffCall<ConditionSnapshotResponse>(request, {
    method: 'PUT',
    backendPath: `/api/v1/conditions/${parsedParam.data.kind}/override`,
    instance,
    body: parsedBody.data,
    schema: ConditionSnapshotResponseSchema,
    clearCookiesOnForbidden: false,
  });
}

export async function DELETE(
  request: NextRequest,
  context: AdminConditionOverrideRouteContext,
): Promise<NextResponse> {
  const { kind: rawKind } = await context.params;
  const instance = `/api/admin/conditions/${rawKind}/override`;
  const requestId = extractRequestId(request);

  const csrfRejection = enforceCsrf(request, instance, requestId);
  if (csrfRejection) {
    return csrfRejection;
  }

  const parsedParam = ConditionKindParamSchema.safeParse({ kind: rawKind });
  if (!parsedParam.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Condition kind must be one of weather, snow, or road_prislop.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<ConditionSnapshotResponse>(request, {
    method: 'DELETE',
    backendPath: `/api/v1/conditions/${parsedParam.data.kind}/override`,
    instance,
    schema: ConditionSnapshotResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
