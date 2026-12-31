import { USER_ROLE, type UserRole } from '@borsa/shared';

export interface DashboardRoleRule {
  readonly prefix: string;
  readonly allowedRoles: readonly UserRole[];
}

export const DASHBOARD_ROLE_RULES: readonly DashboardRoleRule[] = [
  {
    prefix: '/dashboard/admin',
    allowedRoles: [USER_ROLE.ADMIN],
  },
  {
    prefix: '/dashboard/moderator',
    allowedRoles: [USER_ROLE.MODERATOR, USER_ROLE.ADMIN],
  },
  {
    prefix: '/dashboard/owner',
    allowedRoles: [USER_ROLE.BUSINESS_OWNER, USER_ROLE.ADMIN],
  },
  {
    prefix: '/dashboard',
    allowedRoles: [USER_ROLE.BUSINESS_OWNER, USER_ROLE.MODERATOR, USER_ROLE.ADMIN],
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
