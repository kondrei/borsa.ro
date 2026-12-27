import { z } from 'zod';
import {
  OAUTH_PROVIDER,
  OAUTH_PROVIDERS,
  USER_ACTION_TOKEN_PURPOSE,
  USER_ACTION_TOKEN_PURPOSES,
  USER_ROLE,
  USER_STATUS,
  USER_STATUSES,
} from './enums.js';
import { EntityIdParamSchema, EntityIdSchema } from './id-param.schema.js';
import { PaginationQuerySchema } from './pagination.schema.js';
import { UserRoleSchema } from './role.schema.js';

export {
  OAUTH_PROVIDER,
  OAUTH_PROVIDERS,
  USER_ACTION_TOKEN_PURPOSE,
  USER_ACTION_TOKEN_PURPOSES,
  USER_STATUS,
  USER_STATUSES,
};
export const UserStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof UserStatusSchema>;

export const UserActionTokenPurposeSchema = z.enum(USER_ACTION_TOKEN_PURPOSES);
export type UserActionTokenPurpose = z.infer<typeof UserActionTokenPurposeSchema>;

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

export const UpdateProfileRequestSchema = z.strictObject({
  displayName: z.string().trim().min(2).max(80),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const ChangePasswordRequestSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(10).max(128),
});
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const ChangePasswordResponseSchema = z.strictObject({
  changed: z.literal(true),
  revokedOtherSessionsCount: z.number().int().min(0),
});
export type ChangePasswordResponse = z.infer<typeof ChangePasswordResponseSchema>;

export const ForgotPasswordRequestSchema = z.strictObject({
  email: EmailSchema,
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;

export const ForgotPasswordResponseSchema = z.strictObject({
  accepted: z.literal(true),
});
export type ForgotPasswordResponse = z.infer<typeof ForgotPasswordResponseSchema>;

export const ResetPasswordRequestSchema = z.strictObject({
  token: z.string().min(16).max(512),
  newPassword: z.string().min(10).max(128),
});
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

export const ResetPasswordResponseSchema = z.strictObject({
  reset: z.literal(true),
  revokedSessionsCount: z.number().int().min(0),
});
export type ResetPasswordResponse = z.infer<typeof ResetPasswordResponseSchema>;

export const VerifyEmailRequestSchema = z.strictObject({
  token: z.string().min(16).max(512),
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;

export const VerifyEmailResponseSchema = z.strictObject({
  user: AuthUserResponseSchema,
});
export type VerifyEmailResponse = z.infer<typeof VerifyEmailResponseSchema>;

export const ResendVerificationResponseSchema = z.strictObject({
  sent: z.literal(true),
});
export type ResendVerificationResponse = z.infer<typeof ResendVerificationResponseSchema>;

export const AcceptInvitationRequestSchema = z.strictObject({
  token: z.string().min(16).max(512),
  password: z.string().min(10).max(128),
  displayName: z.string().trim().min(2).max(80).optional(),
});
export type AcceptInvitationRequest = z.infer<typeof AcceptInvitationRequestSchema>;

export const ListAdminUsersQuerySchema = z.strictObject({
  ...PaginationQuerySchema.shape,
  role: AssignableUserRoleSchema.optional(),
  status: UserStatusSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type ListAdminUsersQuery = z.infer<typeof ListAdminUsersQuerySchema>;

export const MANAGEABLE_USER_STATUSES = [USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED] as const;

export const ManageableUserStatusSchema = z.enum(MANAGEABLE_USER_STATUSES);
export type ManageableUserStatus = z.infer<typeof ManageableUserStatusSchema>;

export const UpdateUserStatusRequestSchema = z.strictObject({
  status: ManageableUserStatusSchema,
  reason: z.string().trim().min(3).max(500).nullable().optional(),
});
export type UpdateUserStatusRequest = z.infer<typeof UpdateUserStatusRequestSchema>;

export const UpdateUserStatusResponseSchema = z.strictObject({
  user: AuthUserResponseSchema,
  previousStatus: UserStatusSchema,
  revokedSessionsCount: z.number().int().min(0),
});
export type UpdateUserStatusResponse = z.infer<typeof UpdateUserStatusResponseSchema>;

export const CreateAdminInvitationRequestSchema = z.strictObject({
  email: EmailSchema,
  displayName: z.string().trim().min(2).max(80),
  role: AssignableUserRoleSchema,
});
export type CreateAdminInvitationRequest = z.infer<typeof CreateAdminInvitationRequestSchema>;

export const CreateAdminInvitationResponseSchema = z.strictObject({
  user: AuthUserResponseSchema,
  expiresAt: z.iso.datetime(),
});
export type CreateAdminInvitationResponse = z.infer<typeof CreateAdminInvitationResponseSchema>;
