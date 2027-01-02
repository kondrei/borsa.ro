import { USER_ROLE, type UserRole } from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n/config';

export interface DashboardRoleRule {
  readonly prefix: string;
  readonly allowedRoles: readonly UserRole[];
}

export const OWNER_DASHBOARD_ROLES: readonly UserRole[] = [
  USER_ROLE.BUSINESS_OWNER,
  USER_ROLE.ADMIN,
] as const;

export const MODERATION_DASHBOARD_ROLES: readonly UserRole[] = [
  USER_ROLE.MODERATOR,
  USER_ROLE.ADMIN,
] as const;

export const ADMIN_DASHBOARD_ROLES: readonly UserRole[] = [USER_ROLE.ADMIN] as const;

export const BILLING_DASHBOARD_ROLES: readonly UserRole[] = [
  USER_ROLE.MEMBER,
  USER_ROLE.CONTRIBUTOR,
  USER_ROLE.BUSINESS_OWNER,
  USER_ROLE.MODERATOR,
  USER_ROLE.ADMIN,
] as const;

export const DASHBOARD_ROLE_RULES: readonly DashboardRoleRule[] = [
  {
    prefix: '/dashboard/admin',
    allowedRoles: ADMIN_DASHBOARD_ROLES,
  },
  {
    prefix: '/dashboard/moderation',
    allowedRoles: MODERATION_DASHBOARD_ROLES,
  },
  {
    prefix: '/dashboard/moderator',
    allowedRoles: MODERATION_DASHBOARD_ROLES,
  },
  {
    prefix: '/dashboard/manage',
    allowedRoles: MODERATION_DASHBOARD_ROLES,
  },
  {
    prefix: '/dashboard/owner',
    allowedRoles: OWNER_DASHBOARD_ROLES,
  },
  {
    prefix: '/dashboard/billing',
    allowedRoles: BILLING_DASHBOARD_ROLES,
  },
] as const;

export const PROTECTED_ROUTE_PREFIXES = ['/account', '/dashboard', '/comunitate/nou'] as const;
export const GUEST_ONLY_AUTH_PREFIXES = ['/auth/login', '/auth/register'] as const;

function matchesPathPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function isProtectedPath(localeStrippedPath: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some((prefix) => matchesPathPrefix(localeStrippedPath, prefix));
}

export function isGuestOnlyAuthPath(localeStrippedPath: string): boolean {
  return GUEST_ONLY_AUTH_PREFIXES.some((prefix) => matchesPathPrefix(localeStrippedPath, prefix));
}

export function getRequiredRolesForPath(localeStrippedPath: string): readonly UserRole[] | null {
  for (const rule of DASHBOARD_ROLE_RULES) {
    if (matchesPathPrefix(localeStrippedPath, rule.prefix)) {
      return rule.allowedRoles;
    }
  }
  return null;
}

export function hasRequiredRole(userRole: UserRole, allowedRoles: readonly UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}

export function canAccessOwnerDashboard(role: UserRole): boolean {
  return hasRequiredRole(role, OWNER_DASHBOARD_ROLES);
}

export function canAccessModerationDashboard(role: UserRole): boolean {
  return hasRequiredRole(role, MODERATION_DASHBOARD_ROLES);
}

export function canAccessAdminDashboard(role: UserRole): boolean {
  return hasRequiredRole(role, ADMIN_DASHBOARD_ROLES);
}

export function hasDashboardPortalAccess(role: UserRole, billingEnabled = false): boolean {
  return (
    canAccessOwnerDashboard(role) ||
    canAccessModerationDashboard(role) ||
    canAccessAdminDashboard(role) ||
    (billingEnabled && hasRequiredRole(role, BILLING_DASHBOARD_ROLES))
  );
}

/**
 * Resolves the primary permitted dashboard destination for a user role,
 * or `null` when the role has no dashboard sections available.
 */
export function getPrimaryDashboardPath(
  locale: ContentLocale,
  role: UserRole,
  billingEnabled = false,
): string | null {
  if (canAccessAdminDashboard(role)) {
    return `/${locale}/dashboard/admin/users`;
  }
  if (canAccessModerationDashboard(role)) {
    return `/${locale}/dashboard/moderation`;
  }
  if (canAccessOwnerDashboard(role)) {
    return `/${locale}/dashboard/owner`;
  }
  if (billingEnabled && hasRequiredRole(role, BILLING_DASHBOARD_ROLES)) {
    return `/${locale}/dashboard/billing`;
  }
  return null;
}
