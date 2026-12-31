import type { AuthUserResponse, ConditionSnapshotResponse } from '@borsa/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminConditionsPanel, AdminUsersPanel } from '@/components/features/dashboard';
import { getDashboardDictionary } from '@/lib/i18n';

const {
  fetchAdminUsersMock,
  updateAdminUserRoleMock,
  updateAdminUserStatusMock,
  createAdminInvitationMock,
  setAdminConditionOverrideMock,
  clearAdminConditionOverrideMock,
} = vi.hoisted(() => ({
  fetchAdminUsersMock: vi.fn(),
  updateAdminUserRoleMock: vi.fn(),
  updateAdminUserStatusMock: vi.fn(),
  createAdminInvitationMock: vi.fn(),
  setAdminConditionOverrideMock: vi.fn(),
  clearAdminConditionOverrideMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/ro/dashboard/admin/users',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    fetchAdminUsers: fetchAdminUsersMock,
    updateAdminUserRole: updateAdminUserRoleMock,
    updateAdminUserStatus: updateAdminUserStatusMock,
    createAdminInvitation: createAdminInvitationMock,
    setAdminConditionOverride: setAdminConditionOverrideMock,
    clearAdminConditionOverride: clearAdminConditionOverrideMock,
  };
});

const adminDict = getDashboardDictionary('ro').admin;

const ADMIN_USER: AuthUserResponse = {
  id: 1,
  email: 'admin@borsa.ro',
  displayName: 'Admin Borșa',
  role: 'admin',
  status: 'active',
  emailVerifiedAt: '2026-01-01T00:00:00.000Z',
  lastLoginAt: '2026-12-31T08:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const MEMBER_USER: AuthUserResponse = {
  id: 2,
  email: 'ion@borsa.ro',
  displayName: 'Ion Membru',
  role: 'member',
  status: 'active',
  emailVerifiedAt: '2026-02-01T00:00:00.000Z',
  lastLoginAt: '2026-12-30T08:00:00.000Z',
  createdAt: '2026-02-01T00:00:00.000Z',
};

const ROAD_SNAPSHOT: ConditionSnapshotResponse = {
  id: 3,
  kind: 'road_prislop',
  severity: 'warning',
  source: 'manual_override',
  summaryRo: 'Viscol puternic pe DN18',
  summaryEn: null,
  summaryIt: null,
  payload: { roadOpen: true, chainsRequired: true },
  fetchedAt: '2026-12-31T10:00:00.000Z',
  expiresAt: '2026-12-31T14:00:00.000Z',
  isStale: false,
  isManualOverride: true,
  overrideReason: 'Alertă Salvamont',
  overriddenByUserId: 1,
  lastError: null,
  updatedAt: '2026-12-31T10:00:00.000Z',
};

describe('Admin Operations Panels', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('disables self-suspension, warns on role change, and invites users', async () => {
    fetchAdminUsersMock.mockResolvedValue({
      items: [ADMIN_USER, MEMBER_USER],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 2,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    updateAdminUserRoleMock.mockResolvedValue({
      user: { ...MEMBER_USER, role: 'moderator' },
      previousRole: 'member',
      revokedSessionsCount: 2,
    });
    createAdminInvitationMock.mockResolvedValue({
      user: MEMBER_USER,
      expiresAt: '2027-01-01T00:00:00.000Z',
    });

    render(
      <AdminUsersPanel
        locale="ro"
        currentAdminId={1}
        labels={adminDict.users}
        genericError={adminDict.genericError}
        requestIdLabel={adminDict.requestIdLabel}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Borșa')).toBeInTheDocument();
      expect(screen.getByText('Ion Membru')).toBeInTheDocument();
    });

    // Self-suspension button for currentAdminId (1) must be disabled
    const suspendButtons = screen.getAllByRole('button', { name: adminDict.users.suspendCta });
    expect(suspendButtons[0]).toBeDisabled();
    expect(suspendButtons[1]).not.toBeDisabled();

    // Open role modal for Ion Membru and verify session-revocation warning
    const roleButtons = screen.getAllByRole('button', { name: adminDict.users.changeRoleCta });
    const memberRoleButton = roleButtons[1];
    expect(memberRoleButton).toBeDefined();
    if (memberRoleButton) {
      fireEvent.click(memberRoleButton);
    }

    expect(screen.getByText(adminDict.users.roleRevocationWarning)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(adminDict.users.roleSelectLabel), {
      target: { value: 'moderator' },
    });
    fireEvent.click(screen.getByRole('button', { name: adminDict.users.confirmCta }));

    await waitFor(() => {
      expect(updateAdminUserRoleMock).toHaveBeenCalledWith(2, { role: 'moderator' });
    });

    // Invite modal
    fireEvent.click(screen.getByRole('button', { name: adminDict.users.inviteCta }));
    fireEvent.change(screen.getByLabelText(new RegExp(adminDict.users.inviteEmailLabel)), {
      target: { value: 'nou@borsa.ro' },
    });
    fireEvent.change(screen.getByLabelText(new RegExp(adminDict.users.inviteDisplayNameLabel)), {
      target: { value: 'Elena Moderator' },
    });
    fireEvent.click(screen.getByRole('button', { name: adminDict.users.inviteSubmitCta }));

    await waitFor(() => {
      expect(createAdminInvitationMock).toHaveBeenCalledWith({
        email: 'nou@borsa.ro',
        displayName: 'Elena Moderator',
        role: 'moderator',
      });
    });
  });

  it('sets and clears manual live-condition overrides', async () => {
    clearAdminConditionOverrideMock.mockResolvedValue({
      ...ROAD_SNAPSHOT,
      isManualOverride: false,
      overrideReason: null,
    });
    setAdminConditionOverrideMock.mockResolvedValue(ROAD_SNAPSHOT);

    render(
      <AdminConditionsPanel
        locale="ro"
        initialItems={[ROAD_SNAPSHOT]}
        labels={adminDict.conditions}
        genericError={adminDict.genericError}
        requestIdLabel={adminDict.requestIdLabel}
      />,
    );

    expect(screen.getByText(adminDict.conditions.manualOverrideBadge)).toBeInTheDocument();

    // Clear existing override
    fireEvent.click(screen.getByRole('button', { name: adminDict.conditions.clearOverrideCta }));
    await waitFor(() => {
      expect(clearAdminConditionOverrideMock).toHaveBeenCalledWith('road_prislop');
    });

    // Set new override
    fireEvent.change(screen.getByLabelText(/Motiv override/i), {
      target: { value: 'Alertă Salvamont DN18' },
    });
    fireEvent.change(screen.getByLabelText(/Rezumat RO/i), {
      target: { value: 'Circulație în condiții de iarnă' },
    });
    fireEvent.click(screen.getByRole('button', { name: adminDict.conditions.setOverrideCta }));

    await waitFor(() => {
      expect(setAdminConditionOverrideMock).toHaveBeenCalledWith(
        'road_prislop',
        expect.objectContaining({
          overrideReason: 'Alertă Salvamont DN18',
          summaryRo: 'Circulație în condiții de iarnă',
        }),
      );
    });
  });
});
