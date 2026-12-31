import {
  ListAdminUsersQuerySchema,
  type AuthUserResponse,
  type PaginatedResult,
} from '@borsa/shared';
import type { NextRequest, NextResponse } from 'next/server';
import { PaginatedAdminUsersResponseSchema } from '@/lib/api';
import { createProblemResponse, executeAuthenticatedBffCall, extractRequestId } from '@/lib/auth';

const INSTANCE = '/api/admin/users';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const parsedQuery = ListAdminUsersQuerySchema.safeParse({
    page: request.nextUrl.searchParams.get('page') ?? undefined,
    limit: request.nextUrl.searchParams.get('limit') ?? undefined,
    role: request.nextUrl.searchParams.get('role') ?? undefined,
    status: request.nextUrl.searchParams.get('status') ?? undefined,
    search: request.nextUrl.searchParams.get('search') ?? undefined,
  });

  if (!parsedQuery.success) {
    return createProblemResponse({
      type: 'https://borsa.ro/problems/validation-error',
      title: 'Validation Failed',
      status: 400,
      detail: 'Invalid admin user list query parameters.',
      instance: INSTANCE,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }

  return executeAuthenticatedBffCall<PaginatedResult<AuthUserResponse>>(request, {
    method: 'GET',
    backendPath: '/api/v1/admin/users',
    instance: INSTANCE,
    query: {
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
      role: parsedQuery.data.role,
      status: parsedQuery.data.status,
      search: parsedQuery.data.search,
    },
    schema: PaginatedAdminUsersResponseSchema,
    clearCookiesOnForbidden: false,
  });
}
