import { AuthResponseSchema, type AuthResponse, type ProblemDetails } from '@borsa/shared';
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { apiFetch, ApiProblemError, generateRequestId, type HttpMethod } from '@/lib/api';
import { clearAuthCookies, readAuthCookiesFromRequest, setAuthCookies } from './cookies';
import { validateSameOriginMutation } from './csrf';
import { coordinateServerRefresh } from './refresh-coordinator';

export const AUTH_ACTION_HEADER = 'x-borsa-auth-action';

export type BffAuthAction = 'session_revoked' | 'account_suspended' | 'session_expired';

export function extractRequestId(request: NextRequest): string {
  const headerValue = request.headers.get('x-request-id')?.trim();
  return headerValue && headerValue.length > 0 ? headerValue : generateRequestId();
}

export function buildBackendForwardHeaders(
  request: NextRequest,
  accessToken?: string,
): Record<string, string> {
  const headers: Record<string, string> = {};

  const userAgent = request.headers.get('user-agent');
  if (userAgent) {
    headers['user-agent'] = userAgent;
  }

  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    headers['x-forwarded-for'] = forwardedFor;
  }

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  return headers;
}

export function createProblemResponse(
  problem: ProblemDetails,
  options?: {
    readonly retryAfterSeconds?: number | undefined;
    readonly authAction?: BffAuthAction | undefined;
    readonly clearCookies?: boolean | undefined;
  },
): NextResponse {
  const headers = new Headers({
    'Content-Type': 'application/problem+json',
    'Cache-Control': 'no-store',
    'x-request-id': problem.requestId,
  });

  if (options?.retryAfterSeconds !== undefined) {
    headers.set('Retry-After', String(options.retryAfterSeconds));
  }

  if (options?.authAction !== undefined) {
    headers.set(AUTH_ACTION_HEADER, options.authAction);
  }

  const response = NextResponse.json(problem, {
    status: problem.status,
    headers,
  });

  if (options?.clearCookies) {
    clearAuthCookies(response);
  }

  return response;
}

export function problemFromError(
  error: unknown,
  instance: string,
  requestId: string,
  options?: {
    readonly clearCookies?: boolean | undefined;
    readonly authAction?: BffAuthAction | undefined;
  },
): NextResponse {
  if (error instanceof ApiProblemError) {
    const problem: ProblemDetails = {
      type: error.type,
      title: error.title,
      status: error.status,
      detail: error.detail,
      instance: error.instance,
      requestId: error.requestId,
      timestamp: error.timestamp,
      ...(error.errors !== undefined ? { errors: [...error.errors] } : {}),
    };
    return createProblemResponse(problem, {
      retryAfterSeconds: error.retryAfterSeconds,
      authAction: options?.authAction,
      clearCookies: options?.clearCookies,
    });
  }

  return createProblemResponse(
    {
      type: 'https://borsa.ro/problems/upstream-unavailable',
      title: 'Service Unavailable',
      status: 503,
      detail: 'Authentication service is temporarily unavailable.',
      instance,
      requestId,
      timestamp: new Date().toISOString(),
    },
    {
      authAction: options?.authAction,
      clearCookies: options?.clearCookies,
    },
  );
}

export function enforceCsrf(
  request: NextRequest,
  instance: string,
  requestId: string,
): NextResponse | null {
  const csrf = validateSameOriginMutation(request);
  if (csrf.ok) {
    return null;
  }

  return createProblemResponse({
    type: 'https://borsa.ro/problems/csrf-rejected',
    title: 'Forbidden',
    status: 403,
    detail: csrf.reason,
    instance,
    requestId,
    timestamp: new Date().toISOString(),
  });
}

export type ParsedBodyResult<T> =
  { readonly ok: true; readonly data: T } | { readonly ok: false; readonly response: NextResponse };

export async function parseValidatedBody<T>(
  request: NextRequest,
  schema: z.ZodType<T>,
  instance: string,
  requestId: string,
): Promise<ParsedBodyResult<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      ok: false,
      response: createProblemResponse({
        type: 'https://borsa.ro/problems/invalid-json',
        title: 'Bad Request',
        status: 400,
        detail: 'Request body must be valid JSON.',
        instance,
        requestId,
        timestamp: new Date().toISOString(),
      }),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: createProblemResponse({
        type: 'https://borsa.ro/problems/validation-error',
        title: 'Validation Failed',
        status: 400,
        detail: 'One or more fields failed validation.',
        instance,
        requestId,
        timestamp: new Date().toISOString(),
        errors: parsed.error.issues.map((issue) => ({
          ...(issue.path.length > 0 ? { field: issue.path.join('.') } : {}),
          message: issue.message,
          code: issue.code,
        })),
      }),
    };
  }

  return { ok: true, data: parsed.data };
}

export async function performBackendRefresh(
  request: NextRequest,
  refreshToken: string,
  requestId: string,
): Promise<AuthResponse> {
  return coordinateServerRefresh(refreshToken, async () => {
    const result = await apiFetch<AuthResponse>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      headers: buildBackendForwardHeaders(request),
      requestId,
      cache: 'no-store',
      schema: AuthResponseSchema,
    });
    return result.data;
  });
}

export interface AuthenticatedBackendCallOptions<TResponse> {
  readonly method: HttpMethod;
  readonly backendPath: string;
  readonly instance: string;
  readonly query?: Record<string, string | number | boolean | undefined> | undefined;
  readonly body?: unknown;
  readonly schema: z.ZodType<TResponse>;
  readonly mapResponse?: ((data: TResponse) => unknown) | undefined;
  readonly clearCookiesOnForbidden?: boolean | undefined;
}

/**
 * Executes an authenticated backend API call on behalf of the browser using HttpOnly cookies.
 * Automatically rotates tokens via `coordinateServerRefresh` if the access token is missing
 * or rejected with `401`, and clears cookies if refresh fails with `401` (reuse/revoked)
 * or `403` (suspended).
 */
export async function executeAuthenticatedBffCall<TResponse>(
  request: NextRequest,
  options: AuthenticatedBackendCallOptions<TResponse>,
): Promise<NextResponse> {
  const requestId = extractRequestId(request);
  const { accessToken, refreshToken } = readAuthCookiesFromRequest(request);

  if (!accessToken && !refreshToken) {
    return createProblemResponse(
      {
        type: 'https://borsa.ro/problems/unauthenticated',
        title: 'Unauthorized',
        status: 401,
        detail: 'Authentication is required to access this resource.',
        instance: options.instance,
        requestId,
        timestamp: new Date().toISOString(),
      },
      { authAction: 'session_expired' },
    );
  }

  let rotatedAuth: AuthResponse | null = null;
  let activeAccessToken = accessToken;

  const clearCookiesOnForbidden = options.clearCookiesOnForbidden ?? true;

  const invokeBackend = async (token: string) =>
    apiFetch<TResponse>(options.backendPath, {
      method: options.method,
      query: options.query,
      body: options.body,
      headers: buildBackendForwardHeaders(request, token),
      requestId,
      cache: 'no-store',
      schema: options.schema,
    });

  if (activeAccessToken) {
    try {
      const result = await invokeBackend(activeAccessToken);
      const responsePayload = options.mapResponse ? options.mapResponse(result.data) : result.data;
      return NextResponse.json(responsePayload, {
        status: result.status,
        headers: {
          'Cache-Control': 'no-store',
          'x-request-id': result.requestId,
        },
      });
    } catch (error: unknown) {
      const isUnauthorized = error instanceof ApiProblemError && error.status === 401;
      if (!isUnauthorized || !refreshToken) {
        const shouldClear =
          clearCookiesOnForbidden && error instanceof ApiProblemError && error.status === 403;
        return problemFromError(error, options.instance, requestId, {
          clearCookies: shouldClear,
          authAction: shouldClear ? 'account_suspended' : undefined,
        });
      }
    }
  }

  if (!refreshToken) {
    return createProblemResponse(
      {
        type: 'https://borsa.ro/problems/unauthenticated',
        title: 'Unauthorized',
        status: 401,
        detail: 'Session expired. Please sign in again.',
        instance: options.instance,
        requestId,
        timestamp: new Date().toISOString(),
      },
      { clearCookies: true, authAction: 'session_expired' },
    );
  }

  try {
    rotatedAuth = await performBackendRefresh(request, refreshToken, requestId);
    activeAccessToken = rotatedAuth.tokens.accessToken;
  } catch (refreshError: unknown) {
    const status = refreshError instanceof ApiProblemError ? refreshError.status : 503;
    const isAuthFailure = status === 401 || status === 403;
    const authAction: BffAuthAction | undefined =
      status === 403 ? 'account_suspended' : status === 401 ? 'session_revoked' : undefined;

    return problemFromError(refreshError, options.instance, requestId, {
      clearCookies: isAuthFailure,
      authAction,
    });
  }

  try {
    const result = await invokeBackend(activeAccessToken);
    const responsePayload = options.mapResponse ? options.mapResponse(result.data) : result.data;
    const response = NextResponse.json(responsePayload, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
        'x-request-id': result.requestId,
      },
    });
    setAuthCookies(response, rotatedAuth.tokens);
    return response;
  } catch (error: unknown) {
    const response = problemFromError(error, options.instance, requestId);
    setAuthCookies(response, rotatedAuth.tokens);
    return response;
  }
}
