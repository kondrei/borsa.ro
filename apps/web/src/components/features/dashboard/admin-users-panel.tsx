'use client';

import {
  ASSIGNABLE_USER_ROLES,
  CreateAdminInvitationRequestSchema,
  USER_ROLE,
  USER_STATUS,
  USER_STATUSES,
  UpdateUserRoleRequestSchema,
  type AssignableUserRole,
  type AuthUserResponse,
  type UserStatus,
} from '@borsa/shared';
import { AlertTriangle, Search, Shield, UserPlus, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Badge, Button, FormField, Input, ProblemBanner, StatusBanner } from '@/components/ui';
import {
  ApiProblemError,
  createAdminInvitation,
  fetchAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
} from '@/lib/api';
import type { AdminDashboardLabels, ContentLocale } from '@/lib/i18n';
import { normalizeUnknownError } from '../auth/form-errors';

export interface AdminUsersPanelProps {
  readonly locale: ContentLocale;
  readonly currentAdminId: number;
  readonly labels: AdminDashboardLabels['users'];
  readonly genericError: string;
  readonly requestIdLabel: string;
}

export function AdminUsersPanel({
  locale,
  currentAdminId,
  labels,
  genericError,
  requestIdLabel,
}: Readonly<AdminUsersPanelProps>): ReactNode {
  const router = useRouter();
  const pathname = usePathname() ?? `/${locale}/dashboard/admin/users`;
  const searchParams = useSearchParams();

  const urlRole = (searchParams?.get('role') ?? '') as '' | AssignableUserRole;
  const urlStatus = (searchParams?.get('status') ?? '') as '' | UserStatus;
  const urlSearch = searchParams?.get('search') ?? '';
  const urlPage = Math.max(1, Number.parseInt(searchParams?.get('page') ?? '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [users, setUsers] = useState<readonly AuthUserResponse[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);

  // Role modal state
  const [roleTarget, setRoleTarget] = useState<AuthUserResponse | null>(null);
  const [nextRole, setNextRole] = useState<AssignableUserRole>(USER_ROLE.MEMBER);
  const [roleReason, setRoleReason] = useState('');
  const [roleError, setRoleError] = useState<ApiProblemError | null>(null);
  const [isSavingRole, setIsSavingRole] = useState(false);

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<AssignableUserRole>(USER_ROLE.MODERATOR);
  const [inviteError, setInviteError] = useState<ApiProblemError | null>(null);
  const [isInviting, setIsInviting] = useState(false);

  const updateUrlParams = (patch: Record<string, string | null>): void => {
    const next = new URLSearchParams(searchParams?.toString() ?? '');
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value.trim().length === 0) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const loadUsers = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchAdminUsers({
        page: urlPage,
        limit: 20,
        ...(urlRole ? { role: urlRole } : {}),
        ...(urlStatus ? { status: urlStatus } : {}),
        ...(urlSearch.trim().length > 0 ? { search: urlSearch.trim() } : {}),
      });
      setUsers(result.items);
      setTotalPages(Math.max(1, result.meta.totalPages));
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsLoading(false);
    }
  }, [genericError, urlPage, urlRole, urlSearch, urlStatus]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    updateUrlParams({ search: searchInput.trim() || null, page: '1' });
  };

  const openRoleModal = (user: AuthUserResponse): void => {
    const currentRole = (
      ASSIGNABLE_USER_ROLES.includes(user.role as AssignableUserRole) ? user.role : USER_ROLE.MEMBER
    ) as AssignableUserRole;
    setRoleTarget(user);
    setNextRole(currentRole);
    setRoleReason('');
    setRoleError(null);
  };

  const handleRoleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!roleTarget) return;
    setRoleError(null);
    setNotice(null);

    const trimmedReason = roleReason.trim();
    const parsed = UpdateUserRoleRequestSchema.safeParse({
      role: nextRole,
      ...(trimmedReason.length > 0 ? { reason: trimmedReason } : {}),
    });

    if (!parsed.success) {
      setRoleError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: parsed.error.issues[0]?.message ?? genericError,
          instance: `/api/admin/users/${roleTarget.id}/role`,
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    setIsSavingRole(true);
    try {
      await updateAdminUserRole(roleTarget.id, parsed.data);
      setNotice(labels.roleUpdatedNotice);
      setRoleTarget(null);
      await loadUsers();
    } catch (err: unknown) {
      setRoleError(normalizeUnknownError(err, genericError));
    } finally {
      setIsSavingRole(false);
    }
  };

  const handleToggleStatus = async (user: AuthUserResponse): Promise<void> => {
    if (user.id === currentAdminId) {
      return;
    }
    setError(null);
    setNotice(null);
    setBusyUserId(user.id);

    const nextStatus =
      user.status === USER_STATUS.SUSPENDED ? USER_STATUS.ACTIVE : USER_STATUS.SUSPENDED;

    try {
      await updateAdminUserStatus(user.id, { status: nextStatus });
      setNotice(labels.statusUpdatedNotice);
      await loadUsers();
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setInviteError(null);
    setNotice(null);

    const parsed = CreateAdminInvitationRequestSchema.safeParse({
      email: inviteEmail,
      displayName: inviteName,
      role: inviteRole,
    });

    if (!parsed.success) {
      setInviteError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: parsed.error.issues[0]?.message ?? genericError,
          instance: '/api/admin/invitations',
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    setIsInviting(true);
    try {
      await createAdminInvitation(parsed.data);
      setNotice(labels.inviteSuccessNotice);
      setInviteOpen(false);
      setInviteEmail('');
      setInviteName('');
      await loadUsers();
    } catch (err: unknown) {
      setInviteError(normalizeUnknownError(err, genericError));
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
              {labels.title}
            </h1>
            <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              setInviteError(null);
              setInviteOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {labels.inviteCta}
          </Button>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 max-w-sm gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                }}
                placeholder={labels.searchPlaceholder}
                className="pl-9"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              OK
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label={labels.filterRoleLabel}
              value={urlRole}
              onChange={(event) => {
                updateUrlParams({ role: event.target.value || null, page: '1' });
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">
                {labels.filterRoleLabel}: {labels.allFilter}
              </option>
              {ASSIGNABLE_USER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {labels.roles[role]}
                </option>
              ))}
            </select>

            <select
              aria-label={labels.filterStatusLabel}
              value={urlStatus}
              onChange={(event) => {
                updateUrlParams({ status: event.target.value || null, page: '1' });
              }}
              className="rounded-lg border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value="">
                {labels.filterStatusLabel}: {labels.allFilter}
              </option>
              {USER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {labels.statuses[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      <ProblemBanner error={error} fallbackMessage={genericError} requestIdLabel={requestIdLabel} />

      {/* User List */}
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-4 sm:p-6 space-y-3">
        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted">{labels.loading}</p>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{labels.empty}</p>
        ) : (
          <ul className="space-y-3">
            {users.map((user) => {
              const isSelf = user.id === currentAdminId;
              const isSuspended = user.status === USER_STATUS.SUSPENDED;
              const isBusy = busyUserId === user.id;
              const roleDisplay = labels.roles[user.role as AssignableUserRole] ?? user.role;

              return (
                <li
                  key={user.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-primary">
                        {user.displayName}
                      </span>
                      <span className="text-xs font-mono text-muted tabular-nums">#{user.id}</span>
                      <Badge variant="alpine">{roleDisplay}</Badge>
                      <Badge
                        variant={
                          user.status === 'active'
                            ? 'open'
                            : user.status === 'suspended'
                              ? 'closed'
                              : 'warn'
                        }
                        dot
                      >
                        {labels.statuses[user.status]}
                      </Badge>
                      {isSelf ? <Badge variant="neutral">{labels.selfBadge}</Badge> : null}
                    </div>
                    <p className="truncate text-xs text-secondary">{user.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => {
                        openRoleModal(user);
                      }}
                    >
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      {labels.changeRoleCta}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSelf || isBusy}
                      title={isSelf ? labels.selfSuspendDisabledHint : undefined}
                      className={
                        isSuspended
                          ? 'border-[var(--status-open)]/40 text-emerald-200'
                          : 'border-[var(--status-closed)]/40 text-red-200'
                      }
                      onClick={() => {
                        void handleToggleStatus(user);
                      }}
                    >
                      {isSuspended ? labels.activateCta : labels.suspendCta}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Pagination */}
        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-secondary">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={urlPage <= 1}
              onClick={() => {
                updateUrlParams({ page: String(urlPage - 1) });
              }}
            >
              {labels.previousPageCta}
            </Button>
            <span className="tabular-nums">
              {labels.pageLabel} {urlPage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={urlPage >= totalPages}
              onClick={() => {
                updateUrlParams({ page: String(urlPage + 1) });
              }}
            >
              {labels.nextPageCta}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Role Change Modal */}
      {roleTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={labels.roleModalTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(event) => void handleRoleSubmit(event)}
            className="w-full max-w-md rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-primary">
                {labels.roleModalTitle}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={labels.cancelCta}
                onClick={() => {
                  setRoleTarget(null);
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <p className="text-sm text-secondary">
              {roleTarget.displayName} ({roleTarget.email})
            </p>

            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--status-caution)]/40 bg-amber-950/35 p-3 text-xs text-amber-100">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-caution)]"
                aria-hidden="true"
              />
              <span>{labels.roleRevocationWarning}</span>
            </div>

            <ProblemBanner
              error={roleError}
              fallbackMessage={genericError}
              requestIdLabel={requestIdLabel}
            />

            <FormField id="admin-role-select" label={labels.roleSelectLabel}>
              <select
                id="admin-role-select"
                value={nextRole}
                disabled={isSavingRole}
                onChange={(event) => {
                  setNextRole(event.target.value as AssignableUserRole);
                }}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {ASSIGNABLE_USER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {labels.roles[role]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="admin-role-reason" label={labels.reasonLabel}>
              <Input
                id="admin-role-reason"
                value={roleReason}
                disabled={isSavingRole}
                placeholder={labels.reasonPlaceholder}
                onChange={(event) => {
                  setRoleReason(event.target.value);
                }}
              />
            </FormField>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingRole}
                onClick={() => {
                  setRoleTarget(null);
                }}
              >
                {labels.cancelCta}
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={isSavingRole}>
                {labels.confirmCta}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Invite User Modal */}
      {inviteOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={labels.inviteModalTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(event) => void handleInviteSubmit(event)}
            noValidate
            className="w-full max-w-md rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-primary">
                {labels.inviteModalTitle}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={labels.cancelCta}
                onClick={() => {
                  setInviteOpen(false);
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <ProblemBanner
              error={inviteError}
              fallbackMessage={genericError}
              requestIdLabel={requestIdLabel}
            />

            <FormField id="invite-email" label={labels.inviteEmailLabel} required>
              <Input
                id="invite-email"
                type="email"
                value={inviteEmail}
                disabled={isInviting}
                onChange={(event) => {
                  setInviteEmail(event.target.value);
                }}
                required
              />
            </FormField>

            <FormField id="invite-name" label={labels.inviteDisplayNameLabel} required>
              <Input
                id="invite-name"
                value={inviteName}
                disabled={isInviting}
                onChange={(event) => {
                  setInviteName(event.target.value);
                }}
                required
              />
            </FormField>

            <FormField id="invite-role" label={labels.inviteRoleLabel}>
              <select
                id="invite-role"
                value={inviteRole}
                disabled={isInviting}
                onChange={(event) => {
                  setInviteRole(event.target.value as AssignableUserRole);
                }}
                className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {ASSIGNABLE_USER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {labels.roles[role]}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isInviting}
                onClick={() => {
                  setInviteOpen(false);
                }}
              >
                {labels.cancelCta}
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={isInviting}>
                {labels.inviteSubmitCta}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
