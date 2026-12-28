import {
  AuthSessionListResponseSchema,
  AuthUserResponseSchema,
  ChangePasswordResponseSchema,
  ForgotPasswordResponseSchema,
  LogoutResponseSchema,
  OAuthProviderStatusResponseSchema,
  ResendVerificationResponseSchema,
  ResetPasswordResponseSchema,
  VerifyEmailResponseSchema,
  type AcceptInvitationRequest,
  type AuthSessionListResponse,
  type AuthUserResponse,
  type ChangePasswordRequest,
  type ChangePasswordResponse,
  type ForgotPasswordRequest,
  type ForgotPasswordResponse,
  type LoginRequest,
  type LogoutResponse,
  type OAuthCallbackRequest,
  type OAuthLinkRequest,
  type OAuthProvider,
  type OAuthProviderStatusResponse,
  type RegisterRequest,
  type ResendVerificationResponse,
  type ResetPasswordRequest,
  type ResetPasswordResponse,
  type UpdateProfileRequest,
  type VerifyEmailRequest,
  type VerifyEmailResponse,
} from '@borsa/shared';
import { z } from 'zod';
import { generateRequestId, type HttpMethod } from './client';
import { ApiProblemError, parseProblemDetails, parseRetryAfterHeader } from './errors';

export const BffAuthUserPayloadSchema = z.strictObject({
  user: AuthUserResponseSchema,
});

export type BffAuthUserPayload = z.infer<typeof BffAuthUserPayloadSchema>;

let inFlightClientRefresh: Promise<BffAuthUserPayload> | null = null;

async function readBffPayload(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (
    contentType.includes('application/json') ||
    contentType.includes('application/problem+json')
  ) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  return null;
}

async function bffFetch<TResponse>(
  path: string,
  options: {
    readonly method: HttpMethod;
    readonly body?: unknown;
    readonly schema: z.ZodType<TResponse>;
    readonly signal?: AbortSignal | undefined;
  },
): Promise<TResponse> {
  const requestId = generateRequestId();
  const headers = new Headers({
    Accept: 'application/json',
    'x-request-id': requestId,
  });

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    serializedBody = JSON.stringify(options.body);
  }

  const init: RequestInit = {
    method: options.method,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
  };

  if (serializedBody !== undefined) {
    init.body = serializedBody;
  }
  if (options.signal !== undefined) {
    init.signal = options.signal;
  }

  const response = await fetch(path, init);
  const responseRequestId = response.headers.get('x-request-id') ?? requestId;
  const payload = await readBffPayload(response);

  if (!response.ok) {
    const retryAfterSeconds = parseRetryAfterHeader(response.headers.get('retry-after'));
    throw parseProblemDetails(payload, {
      status: response.status,
      statusText: response.statusText,
      instance: path,
      requestId: responseRequestId,
      retryAfterSeconds,
    });
  }

  const parsed = options.schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiProblemError({
      type: 'https://borsa.ro/problems/invalid-response-contract',
      title: 'Invalid Response',
      status: 502,
      detail: 'Unexpected response payload from authentication endpoint.',
      instance: path,
      requestId: responseRequestId,
      timestamp: new Date().toISOString(),
    });
  }

  return parsed.data;
}

export function loginWithEmail(payload: LoginRequest): Promise<BffAuthUserPayload> {
  return bffFetch('/api/auth/login', {
    method: 'POST',
    body: payload,
    schema: BffAuthUserPayloadSchema,
  });
}

export function registerAccount(payload: RegisterRequest): Promise<BffAuthUserPayload> {
  return bffFetch('/api/auth/register', {
    method: 'POST',
    body: payload,
    schema: BffAuthUserPayloadSchema,
  });
}

/**
 * Deduplicates simultaneous browser-side refresh requests so concurrent tabs/components
 * do not send the same refresh token twice and trigger backend reuse revocation.
 */
export function refreshAuthSession(): Promise<BffAuthUserPayload> {
  if (inFlightClientRefresh) {
    return inFlightClientRefresh;
  }

  inFlightClientRefresh = bffFetch('/api/auth/refresh', {
    method: 'POST',
    schema: BffAuthUserPayloadSchema,
  }).finally(() => {
    inFlightClientRefresh = null;
  });

  return inFlightClientRefresh;
}

export function logoutCurrentSession(): Promise<LogoutResponse> {
  return bffFetch('/api/auth/logout', {
    method: 'POST',
    schema: LogoutResponseSchema,
  });
}

export function logoutAllSessions(): Promise<LogoutResponse> {
  return bffFetch('/api/auth/logout-all', {
    method: 'POST',
    schema: LogoutResponseSchema,
  });
}

export async function fetchCurrentUser(): Promise<AuthUserResponse> {
  const result = await bffFetch('/api/auth/me', {
    method: 'GET',
    schema: BffAuthUserPayloadSchema,
  });
  return result.user;
}

export async function updateCurrentUserProfile(
  payload: UpdateProfileRequest,
): Promise<AuthUserResponse> {
  const result = await bffFetch('/api/auth/me', {
    method: 'PATCH',
    body: payload,
    schema: BffAuthUserPayloadSchema,
  });
  return result.user;
}

export function fetchUserSessions(): Promise<AuthSessionListResponse> {
  return bffFetch('/api/auth/sessions', {
    method: 'GET',
    schema: AuthSessionListResponseSchema,
  });
}

export function revokeUserSession(sessionId: number): Promise<LogoutResponse> {
  return bffFetch(`/api/auth/sessions/${sessionId}`, {
    method: 'DELETE',
    schema: LogoutResponseSchema,
  });
}

export function changeUserPassword(
  payload: ChangePasswordRequest,
): Promise<ChangePasswordResponse> {
  return bffFetch('/api/auth/change-password', {
    method: 'POST',
    body: payload,
    schema: ChangePasswordResponseSchema,
  });
}

export function requestPasswordReset(
  payload: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> {
  return bffFetch('/api/auth/forgot-password', {
    method: 'POST',
    body: payload,
    schema: ForgotPasswordResponseSchema,
  });
}

export function confirmPasswordReset(
  payload: ResetPasswordRequest,
): Promise<ResetPasswordResponse> {
  return bffFetch('/api/auth/reset-password', {
    method: 'POST',
    body: payload,
    schema: ResetPasswordResponseSchema,
  });
}

export function verifyAccountEmail(payload: VerifyEmailRequest): Promise<VerifyEmailResponse> {
  return bffFetch('/api/auth/verify-email', {
    method: 'POST',
    body: payload,
    schema: VerifyEmailResponseSchema,
  });
}

export function resendVerificationEmail(): Promise<ResendVerificationResponse> {
  return bffFetch('/api/auth/resend-verification', {
    method: 'POST',
    schema: ResendVerificationResponseSchema,
  });
}

export function acceptUserInvitation(
  payload: AcceptInvitationRequest,
): Promise<BffAuthUserPayload> {
  return bffFetch('/api/auth/accept-invitation', {
    method: 'POST',
    body: payload,
    schema: BffAuthUserPayloadSchema,
  });
}

export function fetchOAuthProviderStatus(
  provider: OAuthProvider,
): Promise<OAuthProviderStatusResponse> {
  return bffFetch(`/api/auth/oauth/${provider}/status`, {
    method: 'GET',
    schema: OAuthProviderStatusResponseSchema,
  });
}

export function completeOAuthCallback(
  provider: OAuthProvider,
  payload: OAuthCallbackRequest,
): Promise<BffAuthUserPayload> {
  return bffFetch(`/api/auth/oauth/${provider}/callback`, {
    method: 'POST',
    body: payload,
    schema: BffAuthUserPayloadSchema,
  });
}

export function linkOAuthProvider(
  provider: OAuthProvider,
  payload: OAuthLinkRequest,
): Promise<OAuthProviderStatusResponse> {
  return bffFetch(`/api/auth/oauth/${provider}/link`, {
    method: 'POST',
    body: payload,
    schema: OAuthProviderStatusResponseSchema,
  });
}
