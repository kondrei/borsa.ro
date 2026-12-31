import {
  AuditLogResponseSchema,
  AuthUserResponseSchema,
  ConditionKindParamSchema,
  ConditionOverviewResponseSchema,
  ConditionSnapshotResponseSchema,
  CreateAdminInvitationRequestSchema,
  CreateAdminInvitationResponseSchema,
  IdParamSchema,
  ListAdminUsersQuerySchema,
  ListAuditLogsQuerySchema,
  OverrideConditionRequestSchema,
  RefreshConditionsRequestSchema,
  UpdateUserRoleRequestSchema,
  UpdateUserRoleResponseSchema,
  UpdateUserStatusRequestSchema,
  UpdateUserStatusResponseSchema,
  type AuditLogResponse,
  type AuthUserResponse,
  type ConditionKind,
  type ConditionOverviewResponse,
  type ConditionSnapshotResponse,
  type CreateAdminInvitationRequest,
  type CreateAdminInvitationResponse,
  type ListAdminUsersQuery,
  type ListAuditLogsQuery,
  type OverrideConditionRequest,
  type PaginatedResult,
  type RefreshConditionsRequest,
  type UpdateUserRoleRequest,
  type UpdateUserRoleResponse,
  type UpdateUserStatusRequest,
  type UpdateUserStatusResponse,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch } from './client';

function resolveBffOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
}

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const PaginatedAdminUsersResponseSchema = z.strictObject({
  items: z.array(AuthUserResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedAuditLogsResponseSchema = z.strictObject({
  items: z.array(AuditLogResponseSchema),
  meta: PaginationMetaSchema,
});

export async function fetchAdminUsers(
  query: Partial<ListAdminUsersQuery> = {},
): Promise<PaginatedResult<AuthUserResponse>> {
  const parsed = ListAdminUsersQuerySchema.parse(query);
  const result = await apiFetch<PaginatedResult<AuthUserResponse>>('/api/admin/users', {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    query: {
      page: parsed.page,
      limit: parsed.limit,
      role: parsed.role,
      status: parsed.status,
      search: parsed.search,
    },
    schema: PaginatedAdminUsersResponseSchema,
  });
  return result.data;
}

export async function updateAdminUserRole(
  userId: number,
  payload: UpdateUserRoleRequest,
): Promise<UpdateUserRoleResponse> {
  const parsedId = IdParamSchema.parse({ id: userId });
  const validated = UpdateUserRoleRequestSchema.parse(payload);
  const result = await apiFetch<UpdateUserRoleResponse>(`/api/admin/users/${parsedId.id}/role`, {
    method: 'PATCH',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: UpdateUserRoleResponseSchema,
  });
  return result.data;
}

export async function updateAdminUserStatus(
  userId: number,
  payload: UpdateUserStatusRequest,
): Promise<UpdateUserStatusResponse> {
  const parsedId = IdParamSchema.parse({ id: userId });
  const validated = UpdateUserStatusRequestSchema.parse(payload);
  const result = await apiFetch<UpdateUserStatusResponse>(
    `/api/admin/users/${parsedId.id}/status`,
    {
      method: 'PATCH',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      body: validated,
      schema: UpdateUserStatusResponseSchema,
    },
  );
  return result.data;
}

export async function createAdminInvitation(
  payload: CreateAdminInvitationRequest,
): Promise<CreateAdminInvitationResponse> {
  const validated = CreateAdminInvitationRequestSchema.parse(payload);
  const result = await apiFetch<CreateAdminInvitationResponse>('/api/admin/invitations', {
    method: 'POST',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: CreateAdminInvitationResponseSchema,
  });
  return result.data;
}

export async function setAdminConditionOverride(
  kind: ConditionKind,
  payload: OverrideConditionRequest,
): Promise<ConditionSnapshotResponse> {
  const parsedKind = ConditionKindParamSchema.parse({ kind });
  const validated = OverrideConditionRequestSchema.parse(payload);
  const result = await apiFetch<ConditionSnapshotResponse>(
    `/api/admin/conditions/${parsedKind.kind}/override`,
    {
      method: 'PUT',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      body: validated,
      schema: ConditionSnapshotResponseSchema,
    },
  );
  return result.data;
}

export async function clearAdminConditionOverride(
  kind: ConditionKind,
): Promise<ConditionSnapshotResponse> {
  const parsedKind = ConditionKindParamSchema.parse({ kind });
  const result = await apiFetch<ConditionSnapshotResponse>(
    `/api/admin/conditions/${parsedKind.kind}/override`,
    {
      method: 'DELETE',
      baseUrl: resolveBffOrigin(),
      cache: 'no-store',
      schema: ConditionSnapshotResponseSchema,
    },
  );
  return result.data;
}

export async function refreshAdminConditions(
  payload: RefreshConditionsRequest = {},
): Promise<ConditionOverviewResponse> {
  const validated = RefreshConditionsRequestSchema.parse(payload);
  const result = await apiFetch<ConditionOverviewResponse>('/api/admin/conditions/refresh', {
    method: 'POST',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: ConditionOverviewResponseSchema,
  });
  return result.data;
}

export async function fetchAdminAuditLogs(
  query: Partial<ListAuditLogsQuery> = {},
): Promise<PaginatedResult<AuditLogResponse>> {
  const parsed = ListAuditLogsQuerySchema.parse(query);
  const result = await apiFetch<PaginatedResult<AuditLogResponse>>('/api/admin/audit-logs', {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    query: {
      page: parsed.page,
      limit: parsed.limit,
      action: parsed.action,
      actorId: parsed.actorId,
      targetType: parsed.targetType,
      targetId: parsed.targetId,
    },
    schema: PaginatedAuditLogsResponseSchema,
  });
  return result.data;
}
