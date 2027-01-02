import { USER_ROLE, type AuthUserResponse } from '@borsa/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardShell } from '@/components/features/dashboard';
import { ConfirmDeleteModal } from '@/components/features/manage';
import { getRequiredRolesForPath, hasRequiredRole } from '@/lib/auth/roles';
import { getDashboardDictionary, getManageDictionary } from '@/lib/i18n';
import { bucharestInputToIso, isoToBucharestInput, slugifyText } from '@/lib/manage/datetime';
import {
  getAllowedArticleTransitions,
  getAllowedBusinessTransitions,
  getAllowedEventTransitions,
} from '@/lib/manage/state-machines';

vi.mock('next/navigation', () => ({
  usePathname: () => '/ro/dashboard/manage/businesses',
}));

const shellLabels = getDashboardDictionary('ro').shell;
const manageDict = getManageDictionary('ro');

function makeUser(role: AuthUserResponse['role']): AuthUserResponse {
  return {
    id: 42,
    email: `${role}@borsa.ro`,
    displayName: `Test ${role}`,
    role,
    status: 'active',
    emailVerifiedAt: '2026-12-31T10:00:00.000Z',
    lastLoginAt: '2026-12-31T10:00:00.000Z',
    createdAt: '2026-01-01T10:00:00.000Z',
  };
}

describe('Chapter 7 RBAC, Navigation & Utilities', () => {
  it('enforces moderator/admin access on /dashboard/manage/*', () => {
    const manageRoles = getRequiredRolesForPath('/dashboard/manage/businesses') ?? [];
    expect(hasRequiredRole(USER_ROLE.MEMBER, manageRoles)).toBe(false);
    expect(hasRequiredRole(USER_ROLE.CONTRIBUTOR, manageRoles)).toBe(false);
    expect(hasRequiredRole(USER_ROLE.BUSINESS_OWNER, manageRoles)).toBe(false);
    expect(hasRequiredRole(USER_ROLE.MODERATOR, manageRoles)).toBe(true);
    expect(hasRequiredRole(USER_ROLE.ADMIN, manageRoles)).toBe(true);
  });

  it('shows Management navigation section only to moderator and admin', () => {
    const { rerender } = render(
      <DashboardShell
        locale="ro"
        user={makeUser(USER_ROLE.BUSINESS_OWNER)}
        roleLabel="Proprietar"
        labels={shellLabels}
        billingEnabled={false}
      >
        <div>Content</div>
      </DashboardShell>,
    );

    expect(screen.queryByRole('link', { name: shellLabels.manageBusinessesNav })).toBeNull();
    expect(screen.queryByRole('link', { name: shellLabels.managePlacesNav })).toBeNull();

    rerender(
      <DashboardShell
        locale="ro"
        user={makeUser(USER_ROLE.MODERATOR)}
        roleLabel="Moderator"
        labels={shellLabels}
        billingEnabled={false}
      >
        <div>Content</div>
      </DashboardShell>,
    );

    expect(
      screen.getAllByRole('link', { name: shellLabels.manageBusinessesNav }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('link', { name: shellLabels.managePlacesNav }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('link', { name: shellLabels.manageArticlesNav }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('link', { name: shellLabels.manageEventsNav }).length,
    ).toBeGreaterThan(0);
  });

  it('converts Europe/Bucharest datetimes across winter (EET) and summer (EEST)', () => {
    // Winter: Europe/Bucharest is UTC+2
    const winterIso = bucharestInputToIso('2026-01-15T18:30');
    expect(winterIso).toBe('2026-01-15T16:30:00.000Z');
    expect(isoToBucharestInput('2026-01-15T16:30:00.000Z')).toBe('2026-01-15T18:30');

    // Summer: Europe/Bucharest is UTC+3
    const summerIso = bucharestInputToIso('2026-07-15T18:30');
    expect(summerIso).toBe('2026-07-15T15:30:00.000Z');
    expect(isoToBucharestInput('2026-07-15T15:30:00.000Z')).toBe('2026-07-15T18:30');
  });

  it('slugifies Romanian titles with diacritics into valid URL slugs', () => {
    expect(slugifyText('Pensiunea Împărăția Ștefan — Borșa & Țibleș!')).toBe(
      'pensiunea-imparatia-stefan-borsa-tibles',
    );
  });

  it('mirrors backend state machines for businesses, articles, and events', () => {
    expect(getAllowedBusinessTransitions('draft')).toEqual(['published', 'archived']);
    expect(getAllowedBusinessTransitions('published')).toEqual(['suspended', 'archived', 'draft']);
    expect(getAllowedArticleTransitions('draft')).toEqual(['published']);
    expect(getAllowedArticleTransitions('published')).toEqual(['archived']);
    expect(getAllowedArticleTransitions('archived')).toEqual([]);
    expect(getAllowedEventTransitions('published')).toEqual(['cancelled', 'archived']);
    expect(getAllowedEventTransitions('archived')).toEqual([]);
  });

  it('handles ConfirmDeleteModal confirm, cancel, and Escape key', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDeleteModal
        open={true}
        itemLabel="Pensiunea Rodna"
        labels={manageDict.businessesList.confirmDelete}
        isDeleting={false}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('Pensiunea Rodna')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: manageDict.businessesList.confirmDelete.confirmCta }),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
