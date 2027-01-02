'use client';

import type { AuthUserResponse } from '@borsa/shared';
import {
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Store,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import { Badge, Container } from '@/components/ui';
import {
  canAccessAdminDashboard,
  canAccessModerationDashboard,
  canAccessOwnerDashboard,
} from '@/lib/auth/roles';
import type { ContentLocale, DashboardShellLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface DashboardShellProps {
  readonly locale: ContentLocale;
  readonly user: AuthUserResponse;
  readonly roleLabel: string;
  readonly labels: DashboardShellLabels;
  readonly billingEnabled: boolean;
  readonly children: ReactNode;
}

interface DashboardNavItem {
  readonly id:
    | 'owner'
    | 'moderation'
    | 'manage-businesses'
    | 'manage-places'
    | 'manage-articles'
    | 'manage-events'
    | 'admin'
    | 'billing';
  readonly label: string;
  readonly href: string;
  readonly matchPrefix: string;
  readonly icon: typeof Building2;
}

export function DashboardShell({
  locale,
  user,
  roleLabel,
  labels,
  billingEnabled,
  children,
}: Readonly<DashboardShellProps>): ReactNode {
  const pathname = usePathname() ?? '';

  const navItems: DashboardNavItem[] = [];
  const manageNavItems: DashboardNavItem[] = [];

  if (canAccessOwnerDashboard(user.role)) {
    navItems.push({
      id: 'owner',
      label: labels.ownerNav,
      href: `/${locale}/dashboard/owner`,
      matchPrefix: `/${locale}/dashboard/owner`,
      icon: Building2,
    });
  }

  if (canAccessModerationDashboard(user.role)) {
    navItems.push({
      id: 'moderation',
      label: labels.moderationNav,
      href: `/${locale}/dashboard/moderation`,
      matchPrefix: `/${locale}/dashboard/moderation`,
      icon: ShieldAlert,
    });

    manageNavItems.push(
      {
        id: 'manage-businesses',
        label: labels.manageBusinessesNav,
        href: `/${locale}/dashboard/manage/businesses`,
        matchPrefix: `/${locale}/dashboard/manage/businesses`,
        icon: Store,
      },
      {
        id: 'manage-places',
        label: labels.managePlacesNav,
        href: `/${locale}/dashboard/manage/places`,
        matchPrefix: `/${locale}/dashboard/manage/places`,
        icon: MapPin,
      },
      {
        id: 'manage-articles',
        label: labels.manageArticlesNav,
        href: `/${locale}/dashboard/manage/articles`,
        matchPrefix: `/${locale}/dashboard/manage/articles`,
        icon: FileText,
      },
      {
        id: 'manage-events',
        label: labels.manageEventsNav,
        href: `/${locale}/dashboard/manage/events`,
        matchPrefix: `/${locale}/dashboard/manage/events`,
        icon: CalendarDays,
      },
    );
  }

  if (canAccessAdminDashboard(user.role)) {
    navItems.push({
      id: 'admin',
      label: labels.adminNav,
      href: `/${locale}/dashboard/admin/users`,
      matchPrefix: `/${locale}/dashboard/admin`,
      icon: ShieldCheck,
    });
  }

  if (billingEnabled) {
    navItems.push({
      id: 'billing',
      label: labels.billingNav,
      href: `/${locale}/dashboard/billing`,
      matchPrefix: `/${locale}/dashboard/billing`,
      icon: CreditCard,
    });
  }

  const allMobileNavItems: readonly DashboardNavItem[] = [...navItems, ...manageNavItems];

  return (
    <PageHero variant="backdrop" height="sm" imageSrc={PAGE_HERO_IMAGES.twilight}>
      <Container>
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Mobile / Tablet horizontal scrollable navigation bar */}
          {allMobileNavItems.length > 0 ? (
            <nav
              aria-label={labels.navAriaLabel}
              className="flex gap-2 overflow-x-auto pb-1 lg:hidden"
            >
              {allMobileNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                      isActive
                        ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)] font-semibold'
                        : 'border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block">
              <div className="sticky top-22 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl space-y-5">
                <div className="space-y-1.5 border-b border-white/10 pb-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-alpine)]">
                    {labels.portalEyebrow}
                  </p>
                  <p className="truncate font-display text-base font-bold text-primary">
                    {user.displayName}
                  </p>
                  <Badge variant="alpine">{roleLabel}</Badge>
                </div>

                {navItems.length > 0 ? (
                  <nav aria-label={labels.navAriaLabel} className="space-y-1.5">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === item.matchPrefix ||
                        pathname.startsWith(`${item.matchPrefix}/`);
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                            isActive
                              ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)] font-semibold'
                              : 'text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                ) : null}

                {manageNavItems.length > 0 ? (
                  <div className="space-y-1.5 border-t border-white/10 pt-4">
                    <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {labels.manageSectionHeading}
                    </p>
                    <nav aria-label={labels.manageSectionHeading} className="space-y-1">
                      {manageNavItems.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                          pathname === item.matchPrefix ||
                          pathname.startsWith(`${item.matchPrefix}/`);
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            aria-current={isActive ? 'page' : undefined}
                            className={cn(
                              'flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                              isActive
                                ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)] font-semibold'
                                : 'text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        );
                      })}
                    </nav>
                  </div>
                ) : null}

                <div className="border-t border-white/10 pt-4">
                  <Link
                    href={`/${locale}/account`}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-white/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.accountLink}</span>
                  </Link>
                </div>
              </div>
            </aside>

            {/* Main Dashboard Content */}
            <div className="min-w-0 space-y-6">{children}</div>
          </div>
        </div>
      </Container>
    </PageHero>
  );
}
