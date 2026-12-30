'use client';

import type { AuthUserResponse } from '@borsa/shared';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiProblemError,
  fetchCurrentUser,
  logoutAllSessions,
  logoutCurrentSession,
} from '@/lib/api';
import { buildLoginPath } from '@/lib/auth/redirect';
import type { ContentLocale } from '@/lib/i18n/config';

export interface AuthContextValue {
  readonly user: AuthUserResponse | null;
  readonly isAuthenticated: boolean;
  readonly isHydrating: boolean;
  readonly setUser: (user: AuthUserResponse | null) => void;
  readonly refreshUser: () => Promise<AuthUserResponse | null>;
  readonly signOut: (locale: ContentLocale) => Promise<void>;
  readonly signOutAll: (locale: ContentLocale) => Promise<void>;
  readonly handleSessionFailure: (error: unknown, locale: ContentLocale) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  /**
   * Optional server-seeded user (e.g., tests). Omit on the shared public LocaleLayout so
   * public SEO routes never call `cookies()` or embed private user PII in SSR HTML;
   * AuthProvider will hydrate optional session state client-side via `/api/auth/me`.
   */
  initialUser?: AuthUserResponse | null | undefined;
  children: ReactNode;
}

export function AuthProvider({ initialUser, children }: Readonly<AuthProviderProps>): ReactNode {
  const router = useRouter();
  const hasExplicitInitialUser = initialUser !== undefined;
  const [user, setUserState] = useState<AuthUserResponse | null>(initialUser ?? null);
  const [isHydrating, setIsHydrating] = useState<boolean>(!hasExplicitInitialUser);

  const setUser = useCallback((nextUser: AuthUserResponse | null): void => {
    setUserState(nextUser);
    setIsHydrating(false);
  }, []);

  useEffect(() => {
    if (hasExplicitInitialUser) {
      setUserState(initialUser ?? null);
      setIsHydrating(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const nextUser = await fetchCurrentUser();
        if (!cancelled) {
          setUserState(nextUser);
        }
      } catch {
        if (!cancelled) {
          setUserState(null);
        }
      } finally {
        if (!cancelled) {
          setIsHydrating(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasExplicitInitialUser, initialUser]);

  const refreshUser = useCallback(async (): Promise<AuthUserResponse | null> => {
    try {
      const nextUser = await fetchCurrentUser();
      setUserState(nextUser);
      setIsHydrating(false);
      return nextUser;
    } catch (error: unknown) {
      if (error instanceof ApiProblemError && (error.status === 401 || error.status === 403)) {
        setUserState(null);
      }
      setIsHydrating(false);
      return null;
    }
  }, []);

  const signOut = useCallback(
    async (locale: ContentLocale): Promise<void> => {
      try {
        await logoutCurrentSession();
      } catch {
        // BFF clears HttpOnly cookies regardless; continue cleanly.
      }
      setUser(null);
      router.replace(buildLoginPath(locale, { notice: 'signed_out' }));
      router.refresh();
    },
    [router],
  );

  const signOutAll = useCallback(
    async (locale: ContentLocale): Promise<void> => {
      try {
        await logoutAllSessions();
      } catch {
        // BFF clears HttpOnly cookies regardless; continue cleanly.
      }
      setUser(null);
      router.replace(buildLoginPath(locale, { notice: 'signed_out' }));
      router.refresh();
    },
    [router],
  );

  const handleSessionFailure = useCallback(
    (error: unknown, locale: ContentLocale): boolean => {
      if (!(error instanceof ApiProblemError)) {
        return false;
      }
      if (error.status === 401) {
        setUser(null);
        router.replace(buildLoginPath(locale, { notice: 'session_revoked' }));
        router.refresh();
        return true;
      }
      if (error.status === 403) {
        setUser(null);
        router.replace(buildLoginPath(locale, { notice: 'account_suspended' }));
        router.refresh();
        return true;
      }
      return false;
    },
    [router],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isHydrating,
      setUser,
      refreshUser,
      signOut,
      signOutAll,
      handleSessionFailure,
    }),
    [user, isHydrating, setUser, refreshUser, signOut, signOutAll, handleSessionFailure],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
