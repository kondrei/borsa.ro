import {
  AuthUserResponseSchema,
  OAUTH_PROVIDER,
  OAuthProviderStatusResponseSchema,
  type AuthUserResponse,
  type OAuthProvider,
  type OAuthProviderStatusResponse,
  type UserRole,
} from '@borsa/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiFetch, ApiProblemError } from '@/lib/api';
import type { ContentLocale } from '@/lib/i18n/config';
import { readAuthCookiesFromStore } from './cookies';
import { buildLoginPath } from './redirect';
import { hasRequiredRole } from './roles';

export type ServerSessionState =
  | { readonly status: 'authenticated'; readonly user: AuthUserResponse }
  | { readonly status: 'needs_refresh' }
  | { readonly status: 'suspended' }
  | { readonly status: 'unauthenticated' };

export async function getServerSessionState(): Promise<ServerSessionState> {
  const cookieStore = await cookies();
  const { accessToken, refreshToken } = readAuthCookiesFromStore(cookieStore);

  if (!accessToken) {
    return refreshToken ? { status: 'needs_refresh' } : { status: 'unauthenticated' };
  }

  try {
    const result = await apiFetch<AuthUserResponse>('/api/v1/users/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      schema: AuthUserResponseSchema,
    });

    return { status: 'authenticated', user: result.data };
  } catch (error: unknown) {
    if (error instanceof ApiProblemError) {
      if (error.status === 403) {
        return { status: 'suspended' };
      }
      if (error.status === 401 && refreshToken) {
        return { status: 'needs_refresh' };
      }
    }
    return { status: 'unauthenticated' };
  }
}

export async function getServerSession(): Promise<AuthUserResponse | null> {
  const state = await getServerSessionState();
  return state.status === 'authenticated' ? state.user : null;
}

export async function requireAuth(
  locale: ContentLocale,
  currentPath?: string,
): Promise<AuthUserResponse> {
  const state = await getServerSessionState();

  if (state.status === 'authenticated') {
    return state.user;
  }

  if (state.status === 'needs_refresh') {
    const nextParam = currentPath ?? `/${locale}/account`;
    const params = new URLSearchParams({ locale, next: nextParam });
    redirect(`/api/auth/session-refresh?${params.toString()}`);
  }

  if (state.status === 'suspended') {
    redirect(buildLoginPath(locale, { notice: 'account_suspended' }));
  }

  redirect(buildLoginPath(locale, { next: currentPath }));
}

export async function requireRoles(
  locale: ContentLocale,
  allowedRoles: readonly UserRole[],
  currentPath?: string,
): Promise<AuthUserResponse> {
  const user = await requireAuth(locale, currentPath);

  if (!hasRequiredRole(user.role, allowedRoles)) {
    redirect(`/${locale}/unauthorized`);
  }

  return user;
}

export async function getOAuthProviderStatuses(): Promise<Record<OAuthProvider, boolean>> {
  const checkProvider = async (provider: OAuthProvider): Promise<boolean> => {
    try {
      const result = await apiFetch<OAuthProviderStatusResponse>(
        `/api/v1/auth/oauth/${provider}/status`,
        {
          method: 'GET',
          cache: 'no-store',
          timeoutMs: 3000,
          schema: OAuthProviderStatusResponseSchema,
        },
      );
      return result.data.configured;
    } catch {
      return false;
    }
  };

  const [google, facebook] = await Promise.all([
    checkProvider(OAUTH_PROVIDER.GOOGLE),
    checkProvider(OAUTH_PROVIDER.FACEBOOK),
  ]);

  return {
    [OAUTH_PROVIDER.GOOGLE]: google,
    [OAUTH_PROVIDER.FACEBOOK]: facebook,
  };
}
