import {
  ListAuditLogsQuerySchema,
  type AuditLogResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedAuditLogsResponseSchema } from '@/lib/api';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/admin/audit-logs';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ListAuditLogsQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    action: request.nextUrl.searchParams.get('action') ?? undefined,
    actorId: request.nextUrl.searchParams.get('actorId') ?? undefined,
    targetType: request.nextUrl.searchParams.get('targetType') ?? undefined,
    targetId: request.nextUrl.searchParams.get('targetId') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid audit log query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<AuditLogResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/moderation/audit-logs',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      action: parsedQuery.data.action,
      actorId: parsedQuery.data.actorId,
      targetType: parsedQuery.data.targetType,
      targetId: parsedQuery.data.targetId,
    },
    schema: PaginatedAuditLogsResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
