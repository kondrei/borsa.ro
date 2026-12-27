export {
  AuthResponseSchema,
  AuthSessionListResponseSchema,
  AuthSessionResponseSchema,
  AuthTokensResponseSchema,
  AuthUserResponseSchema,
  LoginRequestSchema,
  LogoutRequestSchema,
  LogoutResponseSchema,
  OAuthCallbackRequestSchema,
  OAuthLinkRequestSchema,
  OAuthProviderParamSchema,
  OAuthProviderStatusResponseSchema,
  RefreshTokenRequestSchema,
  RegisterRequestSchema,
  RevokeSessionParamSchema,
  type AuthResponse,
  type AuthSessionListResponse,
  type AuthSessionResponse,
  type AuthTokensResponse,
  type AuthUserResponse,
  type LoginRequest,
  type LogoutRequest,
  type LogoutResponse,
  type OAuthCallbackRequest,
  type OAuthLinkRequest,
  type OAuthProvider,
  type OAuthProviderParam,
  type OAuthProviderStatusResponse,
  type RefreshTokenRequest,
  type RegisterRequest,
  type RevokeSessionParam,
  type UserRole,
  type UserStatus,
} from '@borsa/shared';

export interface RequestMetadata {
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
  readonly correlationId?: string | null;
}
