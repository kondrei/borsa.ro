import { z } from 'zod';
import { OAUTH_PROVIDER, OAUTH_PROVIDERS, USER_ROLE, USER_STATUS, USER_STATUSES } from './enums.js';
import { EntityIdParamSchema, EntityIdSchema } from './id-param.schema.js';
import { UserRoleSchema } from './role.schema.js';

export { OAUTH_PROVIDER, OAUTH_PROVIDERS, USER_STATUS, USER_STATUSES };
export const UserStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof UserStatusSchema>;

export const OAuthProviderSchema = z.enum(OAUTH_PROVIDERS);
export type OAuthProvider = z.infer<typeof OAuthProviderSchema>;

const EmailSchema = z
  .email()
  .max(320)
  .transform((value) => value.trim().toLowerCase());

export const RegisterRequestSchema = z.strictObject({
  email: EmailSchema,
  password: z.string().min(10).max(128),
  displayName: z.string().trim().min(2).max(80),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.strictObject({
  email: EmailSchema,
  password: z.string().min(1).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RefreshTokenRequestSchema = z.strictObject({
  refreshToken: z.string().min(16).max(2048),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const LogoutRequestSchema = z.strictObject({
  refreshToken: z.string().min(16).max(2048),
});
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

export const RevokeSessionParamSchema = z.strictObject({
  sessionId: EntityIdParamSchema,
});
export type RevokeSessionParam = z.infer<typeof RevokeSessionParamSchema>;

export const OAuthProviderParamSchema = z.strictObject({
  provider: OAuthProviderSchema,
});
export type OAuthProviderParam = z.infer<typeof OAuthProviderParamSchema>;

export const OAuthCallbackRequestSchema = z.strictObject({
  code: z.string().min(1).max(2048),
  state: z.string().min(8).max(512),
  redirectUri: z.url().max(512).optional(),
});
export type OAuthCallbackRequest = z.infer<typeof OAuthCallbackRequestSchema>;

export const OAuthLinkRequestSchema = z.strictObject({
  code: z.string().min(1).max(2048),
  state: z.string().min(8).max(512),
  redirectUri: z.url().max(512).optional(),
});
export type OAuthLinkRequest = z.infer<typeof OAuthLinkRequestSchema>;

export const AuthUserResponseSchema = z.strictObject({
  id: EntityIdSchema,
  email: z.email(),
  displayName: z.string().min(1).max(80),
  role: UserRoleSchema,
  status: UserStatusSchema,
  emailVerifiedAt: z.iso.datetime().nullable(),
  lastLoginAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type AuthUserResponse = z.infer<typeof AuthUserResponseSchema>;

export const AuthTokensResponseSchema = z.strictObject({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresInSeconds: z.number().int().positive().nullable(),
});
export type AuthTokensResponse = z.infer<typeof AuthTokensResponseSchema>;

export const AuthResponseSchema = z.strictObject({
  user: AuthUserResponseSchema,
  tokens: AuthTokensResponseSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export const AuthSessionResponseSchema = z.strictObject({
  id: EntityIdSchema,
  familyId: z.uuid(),
  ipAddress: z.string().max(64).nullable(),
  userAgent: z.string().max(512).nullable(),
  createdAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime(),
  isCurrent: z.boolean(),
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const AuthSessionListResponseSchema = z.strictObject({
  sessions: z.array(AuthSessionResponseSchema),
});
export type AuthSessionListResponse = z.infer<typeof AuthSessionListResponseSchema>;

export const LogoutResponseSchema = z.strictObject({
  revokedCount: z.number().int().min(0),
});
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;

export const OAuthProviderStatusResponseSchema = z.strictObject({
  provider: OAuthProviderSchema,
  configured: z.boolean(),
});
export type OAuthProviderStatusResponse = z.infer<typeof OAuthProviderStatusResponseSchema>;

export const ASSIGNABLE_USER_ROLES = [
  USER_ROLE.MEMBER,
  USER_ROLE.CONTRIBUTOR,
  USER_ROLE.BUSINESS_OWNER,
  USER_ROLE.MODERATOR,
  USER_ROLE.ADMIN,
] as const;

export const AssignableUserRoleSchema = z.enum(ASSIGNABLE_USER_ROLES);
export type AssignableUserRole = z.infer<typeof AssignableUserRoleSchema>;

export const UpdateUserRoleRequestSchema = z.strictObject({
  role: AssignableUserRoleSchema,
  reason: z.string().trim().min(3).max(500).nullable().optional(),
});
export type UpdateUserRoleRequest = z.infer<typeof UpdateUserRoleRequestSchema>;

export const UpdateUserRoleResponseSchema = z.strictObject({
  user: AuthUserResponseSchema,
  previousRole: UserRoleSchema,
  revokedSessionsCount: z.number().int().min(0),
});
export type UpdateUserRoleResponse = z.infer<typeof UpdateUserRoleResponseSchema>;
