import { USER_ROLE, type AuthUserResponse } from '@borsa/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardShell } from '@/components/features/dashboard';
import {
  getPrimaryDashboardPath,
  getRequiredRolesForPath,
  hasRequiredRole,
} from '@/lib/auth/roles';
import { getDashboardDictionary } from '@/lib/i18n';

vi.mock('next/navigation', () => ({
  usePathname: () => '/ro/dashboard/owner',
}));

const shellLabels = getDashboardDictionary('ro').shell;

function makeUser(role: AuthUserResponse['role']): AuthUserResponse {
  return {
    id: 1,
    email: `${role}@borsa.ro`,
    displayName: `Test ${role}`,
    role,
    status: 'active',
    emailVerifiedAt: '2026-12-31T10:00:00.000Z',
    lastLoginAt: '2026-12-31T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
  };
}

describe('Dashboard RBAC guards & navigation', () => {
  it('enforces role matrix across owner, moderation, and admin prefixes', () => {
    const ownerRoles = getRequiredRolesForPath('/dashboard/owner') ?? [];
    const modRoles = getRequiredRolesForPath('/dashboard/moderation') ?? [];
    const adminRoles = getRequiredRolesForPath('/dashboard/admin/users') ?? [];

    expect(hasRequiredRole(USER_ROLE.MEMBER, ownerRoles)).toBe(false);
    expect(hasRequiredRole(USER_ROLE.BUSINESS_OWNER, ownerRoles)).toBe(true);
    expect(hasRequiredRole(USER_ROLE.BUSINESS_OWNER, modRoles)).toBe(false);
    expect(hasRequiredRole(USER_ROLE.BUSINESS_OWNER, adminRoles)).toBe(false);

    expect(hasRequiredRole(USER_ROLE.MODERATOR, modRoles)).toBe(true);
    expect(hasRequiredRole(USER_ROLE.MODERATOR, adminRoles)).toBe(false);

    expect(hasRequiredRole(USER_ROLE.ADMIN, ownerRoles)).toBe(true);
    expect(hasRequiredRole(USER_ROLE.ADMIN, modRoles)).toBe(true);
    expect(hasRequiredRole(USER_ROLE.ADMIN, adminRoles)).toBe(true);

    expect(getPrimaryDashboardPath('ro', USER_ROLE.MEMBER, false)).toBeNull();
    expect(getPrimaryDashboardPath('ro', USER_ROLE.BUSINESS_OWNER, false)).toBe(
      '/ro/dashboard/owner',
    );
    expect(getPrimaryDashboardPath('ro', USER_ROLE.MODERATOR, false)).toBe(
      '/ro/dashboard/moderation',
    );
    expect(getPrimaryDashboardPath('ro', USER_ROLE.ADMIN, false)).toBe('/ro/dashboard/admin/users');
  });

  it('shows only permitted nav items for business_owner', () => {
    render(
      <DashboardShell
        locale="ro"
        user={makeUser(USER_ROLE.BUSINESS_OWNER)}
        roleLabel="Proprietar"
        labels={shellLabels}
        billingEnabled={false}
      >
        <div>Body</div>
      </DashboardShell>,
    );

    expect(screen.getAllByRole('link', { name: shellLabels.ownerNav }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: shellLabels.moderationNav })).toBeNull();
    expect(screen.queryByRole('link', { name: shellLabels.adminNav })).toBeNull();
    expect(screen.queryByRole('link', { name: shellLabels.billingNav })).toBeNull();
  });

  it('shows only moderation nav for moderator and all sections for admin', () => {
    const { rerender } = render(
      <DashboardShell
        locale="ro"
        user={makeUser(USER_ROLE.MODERATOR)}
        roleLabel="Moderator"
        labels={shellLabels}
        billingEnabled={false}
      >
        <div>Body</div>
      </DashboardShell>,
    );

    expect(screen.getAllByRole('link', { name: shellLabels.moderationNav }).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByRole('link', { name: shellLabels.ownerNav })).toBeNull();
    expect(screen.queryByRole('link', { name: shellLabels.adminNav })).toBeNull();

    rerender(
      <DashboardShell
        locale="ro"
        user={makeUser(USER_ROLE.ADMIN)}
        roleLabel="Admin"
        labels={shellLabels}
        billingEnabled={true}
      >
        <div>Body</div>
      </DashboardShell>,
    );

    expect(screen.getAllByRole('link', { name: shellLabels.ownerNav }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: shellLabels.moderationNav }).length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByRole('link', { name: shellLabels.adminNav }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: shellLabels.billingNav }).length).toBeGreaterThan(0);
  });
});
