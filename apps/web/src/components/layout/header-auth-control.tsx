'use client';

import { LayoutDashboard, User } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAuth } from '@/components/features/auth/auth-provider';
import { buttonClassName } from '@/components/ui/button';
import { getPrimaryDashboardPath } from '@/lib/auth/roles';
import { isBillingEnabled } from '@/lib/config';
import type { ContentLocale } from '@/lib/i18n/config';

export interface HeaderAuthControlProps {
  locale: ContentLocale;
  signInLabel: string;
  accountLabel: string;
  dashboardLabel?: string | undefined;
  className?: string | undefined;
}

const AUTH_SLOT_CLASSES = 'w-[8.5rem] h-8 shrink-0 justify-center';

export function HeaderAuthControl({
  locale,
  signInLabel,
  accountLabel,
  dashboardLabel,
  className,
}: Readonly<HeaderAuthControlProps>): ReactNode {
  const { user, isHydrating } = useAuth();

  if (isHydrating && !user) {
    return (
      <span
        aria-hidden="true"
        data-testid="header-auth-skeleton"
        className={`inline-flex items-center rounded-xl border border-white/8 bg-white/[0.04] ${AUTH_SLOT_CLASSES} ${className ?? ''}`}
      />
    );
  }

  if (user) {
    const dashboardHref = getPrimaryDashboardPath(locale, user.role, isBillingEnabled());

    return (
      <div className={`items-center gap-1.5 ${className ?? 'inline-flex'}`}>
        {dashboardHref ? (
          <Link
            href={dashboardHref}
            className={buttonClassName(
              'outline',
              'sm',
              'h-8 rounded-xl px-2.5 text-xs text-primary hover:bg-white/10',
            )}
          >
            <LayoutDashboard
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-alpine)]"
              aria-hidden="true"
            />
            <span>{dashboardLabel ?? 'Dashboard'}</span>
          </Link>
        ) : null}

        <Link
          href={`/${locale}/account`}
          aria-label={accountLabel}
          className={buttonClassName(
            'ghost',
            'sm',
            `${AUTH_SLOT_CLASSES} rounded-xl text-primary hover:bg-white/10`,
          )}
        >
          <User className="h-3.5 w-3.5 shrink-0 text-[var(--accent-alpine)]" aria-hidden="true" />
          <span className="truncate">{user.displayName}</span>
        </Link>
      </div>
    );
  }

  return (
    <Link
      href={`/${locale}/auth/login`}
      className={buttonClassName(
        'ghost',
        'sm',
        `${AUTH_SLOT_CLASSES} whitespace-nowrap rounded-xl text-secondary hover:text-primary ${className ?? ''}`,
      )}
    >
      <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{signInLabel}</span>
    </Link>
  );
}
