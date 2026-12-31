'use client';

import {
  ChangePasswordRequestSchema,
  OAUTH_PROVIDER,
  USER_ROLE,
  UpdateProfileRequestSchema,
  type AuthSessionResponse,
  type AuthUserResponse,
  type OAuthProvider,
} from '@borsa/shared';
import {
  KeyRound,
  Laptop,
  LogOut,
  MailCheck,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode, type SubmitEvent } from 'react';
import { PAGE_HERO_IMAGES, PageHero } from '@/components/layout';
import {
  Badge,
  Button,
  Container,
  FormField,
  Input,
  PasswordInput,
  ProblemBanner,
  StatusBanner,
  buttonClassName,
} from '@/components/ui';
import {
  ApiProblemError,
  changeUserPassword,
  fetchUserSessions,
  resendVerificationEmail,
  revokeUserSession,
  updateCurrentUserProfile,
} from '@/lib/api';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { cn } from '@/lib/utils/cn';
import { useAuth } from '../auth/auth-provider';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from '../auth/form-errors';

type AccountTab = 'profile' | 'security' | 'sessions';

export type AccountDashboardDictionary = Pick<
  AuthDictionary,
  'common' | 'roles' | 'statuses' | 'account'
> & {
  register: Pick<AuthDictionary['register'], 'passwordHint'>;
};

export interface AccountDashboardProps {
  locale: ContentLocale;
  dictionary: AccountDashboardDictionary;
  initialUser: AuthUserResponse;
  oauthStatuses: Record<OAuthProvider, boolean>;
  myPostsLabel?: string | undefined;
  billingEnabled?: boolean | undefined;
  billingDashboardLabel?: string | undefined;
}

function formatDateTime(iso: string | null, locale: ContentLocale, emptyLabel: string): string {
  if (!iso) {
    return emptyLabel;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return emptyLabel;
  }
  const localeTag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function AccountDashboard({
  locale,
  dictionary,
  initialUser,
  oauthStatuses,
  myPostsLabel,
  billingEnabled = false,
  billingDashboardLabel,
}: Readonly<AccountDashboardProps>): ReactNode {
  const { user: contextUser, setUser, signOut, signOutAll, handleSessionFailure } = useAuth();
  const activeUser = contextUser ?? initialUser;

  const [activeTab, setActiveTab] = useState<AccountTab>('profile');

  // Profile state
  const [displayName, setDisplayName] = useState(activeUser.displayName);
  const [profileFieldErrors, setProfileFieldErrors] = useState<FieldErrorMap>({});
  const [profileError, setProfileError] = useState<ApiProblemError | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [verificationState, setVerificationState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [verificationError, setVerificationError] = useState<ApiProblemError | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<FieldErrorMap>({});
  const [passwordError, setPasswordError] = useState<ApiProblemError | null>(null);
  const [passwordChangedCount, setPasswordChangedCount] = useState<number | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Sessions state
  const [sessions, setSessions] = useState<readonly AuthSessionResponse[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<ApiProblemError | null>(null);
  const [revokingSessionId, setRevokingSessionId] = useState<number | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser, setUser]);

  useEffect(() => {
    setDisplayName(activeUser.displayName);
  }, [activeUser.displayName]);

  const loadSessions = useCallback(async (): Promise<void> => {
    setIsLoadingSessions(true);
    setSessionsError(null);
    try {
      const result = await fetchUserSessions();
      setSessions(result.sessions);
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      setSessionsError(normalizeUnknownError(error, dictionary.common.genericError));
    } finally {
      setIsLoadingSessions(false);
    }
  }, [dictionary.common.genericError, handleSessionFailure, locale]);

  useEffect(() => {
    if (activeTab === 'sessions') {
      void loadSessions();
    }
  }, [activeTab, loadSessions]);

  const handleProfileSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setProfileError(null);
    setProfileFieldErrors({});
    setProfileSaved(false);

    const parsed = UpdateProfileRequestSchema.safeParse({ displayName });
    if (!parsed.success) {
      setProfileFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateCurrentUserProfile(parsed.data);
      setUser(updated);
      setProfileSaved(true);
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      const problem = normalizeUnknownError(error, dictionary.common.genericError);
      setProfileError(problem);
      setProfileFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleResendVerification = async (): Promise<void> => {
    setVerificationError(null);
    setVerificationState('sending');
    try {
      await resendVerificationEmail();
      setVerificationState('sent');
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      setVerificationError(normalizeUnknownError(error, dictionary.common.genericError));
      setVerificationState('idle');
    }
  };

  const handlePasswordSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordFieldErrors({});
    setPasswordChangedCount(null);

    const parsed = ChangePasswordRequestSchema.safeParse({
      currentPassword,
      newPassword,
    });
    if (!parsed.success) {
      setPasswordFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsChangingPassword(true);
    try {
      const result = await changeUserPassword(parsed.data);
      setCurrentPassword('');
      setNewPassword('');
      setPasswordChangedCount(result.revokedOtherSessionsCount);
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      const problem = normalizeUnknownError(error, dictionary.common.genericError);
      setPasswordError(problem);
      setPasswordFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleRevokeSession = async (session: AuthSessionResponse): Promise<void> => {
    setSessionNotice(null);
    setSessionsError(null);
    setRevokingSessionId(session.id);

    try {
      await revokeUserSession(session.id);
      if (session.isCurrent) {
        await signOut(locale);
        return;
      }
      setSessions((prev) => prev.filter((item) => item.id !== session.id));
      setSessionNotice(dictionary.account.sessions.revokedNotice);
    } catch (error: unknown) {
      if (handleSessionFailure(error, locale)) {
        return;
      }
      setSessionsError(normalizeUnknownError(error, dictionary.common.genericError));
    } finally {
      setRevokingSessionId(null);
    }
  };

  const statusBadgeVariant =
    activeUser.status === 'active'
      ? 'open'
      : activeUser.status === 'pending_verification'
        ? 'warn'
        : 'closed';

  const canAccessOwner =
    activeUser.role === USER_ROLE.BUSINESS_OWNER || activeUser.role === USER_ROLE.ADMIN;
  const canAccessModerator =
    activeUser.role === USER_ROLE.MODERATOR || activeUser.role === USER_ROLE.ADMIN;
  const canAccessAdmin = activeUser.role === USER_ROLE.ADMIN;
  const hasAnyDashboard = canAccessOwner || canAccessModerator || canAccessAdmin || billingEnabled;

  const tabs: ReadonlyArray<{ id: AccountTab; label: string; icon: typeof UserIcon }> = [
    { id: 'profile', label: dictionary.account.tabs.profile, icon: UserIcon },
    { id: 'security', label: dictionary.account.tabs.security, icon: KeyRound },
    { id: 'sessions', label: dictionary.account.tabs.sessions, icon: Laptop },
  ];

  return (
    <PageHero variant="backdrop" height="md" imageSrc={PAGE_HERO_IMAGES.chalets}>
      <Container>
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Header summary card */}
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 sm:p-7 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary">
                    {activeUser.displayName}
                  </h1>
                  <Badge variant="alpine">{dictionary.roles[activeUser.role]}</Badge>
                  <Badge variant={statusBadgeVariant} dot>
                    {dictionary.statuses[activeUser.status]}
                  </Badge>
                </div>
                <p className="text-sm text-secondary">{activeUser.email}</p>
              </div>

              <div className="flex items-center gap-2">
                {activeUser.emailVerifiedAt ? (
                  <Badge variant="open">
                    <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {dictionary.account.profile.emailVerifiedBadge}
                  </Badge>
                ) : (
                  <Badge variant="warn">{dictionary.account.profile.emailUnverifiedBadge}</Badge>
                )}
              </div>
            </div>

            {/* Tab navigation + My Posts shortcut */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5">
              <div
                role="tablist"
                aria-label={dictionary.account.title}
                className="flex flex-wrap gap-2"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`account-tab-${tab.id}`}
                      aria-selected={isSelected}
                      aria-controls={`account-panel-${tab.id}`}
                      onClick={() => {
                        setActiveTab(tab.id);
                      }}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                        isSelected
                          ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)] font-semibold'
                          : 'border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <Link
                href={`/${locale}/account/postari`}
                className={buttonClassName('outline', 'sm', 'rounded-xl')}
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                <span>
                  {myPostsLabel ??
                    (locale === 'en'
                      ? 'My Posts'
                      : locale === 'it'
                        ? 'I miei annunci'
                        : 'Postările mele')}
                </span>
              </Link>
            </div>
          </div>

          {/* Profile Tab */}
          {activeTab === 'profile' ? (
            <div
              id="account-panel-profile"
              role="tabpanel"
              aria-labelledby="account-tab-profile"
              className="grid grid-cols-1 gap-6 lg:grid-cols-3"
            >
              <div className="lg:col-span-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-primary">
                    {dictionary.account.profile.sectionTitle}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.account.profile.sectionSubtitle}
                  </p>
                </div>

                {profileSaved ? (
                  <StatusBanner
                    variant="success"
                    message={dictionary.account.profile.savedSuccess}
                  />
                ) : null}

                <ProblemBanner
                  error={profileError}
                  fallbackMessage={dictionary.common.genericError}
                  requestIdLabel={dictionary.common.requestIdLabel}
                  rateLimitPrefix={dictionary.common.rateLimitPrefix}
                  rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
                />

                <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
                  <FormField
                    id="account-display-name"
                    label={dictionary.common.displayNameLabel}
                    error={profileFieldErrors['displayName']}
                    required
                  >
                    <Input
                      id="account-display-name"
                      name="displayName"
                      type="text"
                      value={displayName}
                      onChange={(event) => {
                        setDisplayName(event.target.value);
                      }}
                      hasError={Boolean(profileFieldErrors['displayName'])}
                      disabled={isSavingProfile}
                      required
                    />
                  </FormField>

                  <FormField id="account-email-readonly" label={dictionary.common.emailLabel}>
                    <Input
                      id="account-email-readonly"
                      type="email"
                      value={activeUser.email}
                      disabled
                      readOnly
                    />
                  </FormField>

                  <div className="pt-1">
                    <Button type="submit" variant="primary" disabled={isSavingProfile}>
                      {isSavingProfile
                        ? dictionary.common.submitting
                        : dictionary.account.profile.saveCta}
                    </Button>
                  </div>
                </form>

                {!activeUser.emailVerifiedAt ? (
                  <div className="space-y-3 border-t border-white/10 pt-5">
                    {verificationState === 'sent' ? (
                      <StatusBanner
                        variant="success"
                        message={dictionary.account.profile.verificationSentNotice}
                      />
                    ) : null}
                    <ProblemBanner
                      error={verificationError}
                      fallbackMessage={dictionary.common.genericError}
                      requestIdLabel={dictionary.common.requestIdLabel}
                      rateLimitPrefix={dictionary.common.rateLimitPrefix}
                      rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={verificationState === 'sending' || verificationState === 'sent'}
                      onClick={() => {
                        void handleResendVerification();
                      }}
                    >
                      {verificationState === 'sending'
                        ? dictionary.common.submitting
                        : dictionary.account.profile.resendVerificationCta}
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
                  <dl className="space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">{dictionary.account.profile.roleLabel}</dt>
                      <dd className="font-medium text-primary">
                        {dictionary.roles[activeUser.role]}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">{dictionary.account.profile.statusLabel}</dt>
                      <dd className="font-medium text-primary">
                        {dictionary.statuses[activeUser.status]}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">{dictionary.account.profile.memberSinceLabel}</dt>
                      <dd className="tabular-nums text-secondary">
                        {formatDateTime(
                          activeUser.createdAt,
                          locale,
                          dictionary.account.sessions.neverUsed,
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">{dictionary.account.profile.lastLoginLabel}</dt>
                      <dd className="tabular-nums text-secondary">
                        {formatDateTime(
                          activeUser.lastLoginAt,
                          locale,
                          dictionary.account.sessions.neverUsed,
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>

                {hasAnyDashboard ? (
                  <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-3">
                    <h3 className="font-display text-base font-semibold text-primary">
                      {dictionary.account.profile.dashboardsTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-secondary">
                      {dictionary.account.profile.dashboardsSubtitle}
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      {canAccessOwner ? (
                        <Link
                          href={`/${locale}/dashboard/owner`}
                          className={buttonClassName('outline', 'sm', 'w-full justify-start')}
                        >
                          <ShieldCheck className="h-4 w-4 text-[var(--accent-alpine)]" />
                          {dictionary.account.profile.ownerDashboardLink}
                        </Link>
                      ) : null}
                      {canAccessModerator ? (
                        <Link
                          href={`/${locale}/dashboard/moderation`}
                          className={buttonClassName('outline', 'sm', 'w-full justify-start')}
                        >
                          <ShieldCheck className="h-4 w-4 text-[var(--accent-alpine)]" />
                          {dictionary.account.profile.moderatorDashboardLink}
                        </Link>
                      ) : null}
                      {canAccessAdmin ? (
                        <Link
                          href={`/${locale}/dashboard/admin/users`}
                          className={buttonClassName('outline', 'sm', 'w-full justify-start')}
                        >
                          <ShieldCheck className="h-4 w-4 text-[var(--accent-alpine)]" />
                          {dictionary.account.profile.adminDashboardLink}
                        </Link>
                      ) : null}
                      {billingEnabled ? (
                        <Link
                          href={`/${locale}/dashboard/billing`}
                          className={buttonClassName('outline', 'sm', 'w-full justify-start')}
                        >
                          <ShieldCheck className="h-4 w-4 text-[var(--accent-alpine)]" />
                          {billingDashboardLabel ?? 'Billing'}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Security Tab */}
          {activeTab === 'security' ? (
            <div
              id="account-panel-security"
              role="tabpanel"
              aria-labelledby="account-tab-security"
              className="space-y-6"
            >
              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-primary">
                    {dictionary.account.security.changePasswordTitle}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.account.security.changePasswordSubtitle}
                  </p>
                </div>

                {passwordChangedCount !== null ? (
                  <StatusBanner
                    variant="success"
                    message={`${dictionary.account.security.changedSuccessPrefix} ${passwordChangedCount}${dictionary.account.security.changedSuccessSuffix ? ` ${dictionary.account.security.changedSuccessSuffix}` : ''}`}
                  />
                ) : null}

                <ProblemBanner
                  error={passwordError}
                  fallbackMessage={dictionary.common.genericError}
                  requestIdLabel={dictionary.common.requestIdLabel}
                  rateLimitPrefix={dictionary.common.rateLimitPrefix}
                  rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
                />

                <form onSubmit={handlePasswordSubmit} noValidate className="max-w-md space-y-4">
                  <FormField
                    id="account-current-password"
                    label={dictionary.common.currentPasswordLabel}
                    error={passwordFieldErrors['currentPassword']}
                    required
                  >
                    <PasswordInput
                      id="account-current-password"
                      name="currentPassword"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(event) => {
                        setCurrentPassword(event.target.value);
                      }}
                      showLabel={dictionary.common.showPasswordLabel}
                      hideLabel={dictionary.common.hidePasswordLabel}
                      hasError={Boolean(passwordFieldErrors['currentPassword'])}
                      disabled={isChangingPassword}
                      required
                    />
                  </FormField>

                  <FormField
                    id="account-new-password"
                    label={dictionary.common.newPasswordLabel}
                    error={passwordFieldErrors['newPassword']}
                    hint={dictionary.register.passwordHint}
                    required
                  >
                    <PasswordInput
                      id="account-new-password"
                      name="newPassword"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                      }}
                      showLabel={dictionary.common.showPasswordLabel}
                      hideLabel={dictionary.common.hidePasswordLabel}
                      hasError={Boolean(passwordFieldErrors['newPassword'])}
                      disabled={isChangingPassword}
                      required
                    />
                  </FormField>

                  <Button type="submit" variant="primary" disabled={isChangingPassword}>
                    {isChangingPassword
                      ? dictionary.common.submitting
                      : dictionary.account.security.submitCta}
                  </Button>
                </form>
              </div>

              {/* Connected OAuth providers status */}
              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-primary">
                    {dictionary.account.security.oauthTitle}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.account.security.oauthSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { id: OAUTH_PROVIDER.GOOGLE, label: 'Google' },
                    { id: OAUTH_PROVIDER.FACEBOOK, label: 'Facebook' },
                  ].map((provider) => {
                    const configured = oauthStatuses[provider.id];
                    return (
                      <div
                        key={provider.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 px-4 py-3"
                      >
                        <span className="text-sm font-medium text-primary">{provider.label}</span>
                        <Badge variant={configured ? 'open' : 'neutral'}>
                          {configured
                            ? dictionary.account.security.oauthConfiguredBadge
                            : dictionary.account.security.oauthNotConfiguredBadge}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sign out controls */}
              <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-primary">
                    {dictionary.account.security.signOutTitle}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.account.security.signOutSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSigningOut}
                    onClick={() => {
                      setIsSigningOut(true);
                      void signOut(locale);
                    }}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {dictionary.account.security.signOutCurrentCta}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSigningOut}
                    className="border-[var(--status-closed)]/40 text-red-200 hover:bg-red-950/50"
                    onClick={() => {
                      setIsSigningOut(true);
                      void signOutAll(locale);
                    }}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {dictionary.account.security.signOutAllCta}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Sessions Tab */}
          {activeTab === 'sessions' ? (
            <div
              id="account-panel-sessions"
              role="tabpanel"
              aria-labelledby="account-tab-sessions"
              className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-primary">
                    {dictionary.account.sessions.sectionTitle}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {dictionary.account.sessions.sectionSubtitle}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoadingSessions}
                  onClick={() => {
                    void loadSessions();
                  }}
                >
                  <RefreshCw
                    className={cn('h-3.5 w-3.5', isLoadingSessions ? 'animate-spin' : undefined)}
                    aria-hidden="true"
                  />
                  {dictionary.account.sessions.refreshListCta}
                </Button>
              </div>

              {sessionNotice ? <StatusBanner variant="success" message={sessionNotice} /> : null}

              <ProblemBanner
                error={sessionsError}
                fallbackMessage={dictionary.common.genericError}
                requestIdLabel={dictionary.common.requestIdLabel}
                rateLimitPrefix={dictionary.common.rateLimitPrefix}
                rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
              />

              {isLoadingSessions ? (
                <p className="py-6 text-center text-sm text-muted">
                  {dictionary.account.sessions.loading}
                </p>
              ) : sessions.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">
                  {dictionary.account.sessions.empty}
                </p>
              ) : (
                <ul className="space-y-3">
                  {sessions.map((session) => {
                    const isRevoking = revokingSessionId === session.id;
                    return (
                      <li
                        key={session.id}
                        className="flex flex-col gap-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-primary">
                              {session.userAgent ?? dictionary.account.sessions.unknownDevice}
                            </span>
                            {session.isCurrent ? (
                              <Badge variant="open" dot>
                                {dictionary.account.sessions.currentBadge}
                              </Badge>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
                            <span>
                              {dictionary.account.sessions.ipLabel}:{' '}
                              <span className="text-secondary">
                                {session.ipAddress ?? dictionary.account.sessions.unknownIp}
                              </span>
                            </span>
                            <span>
                              {dictionary.account.sessions.createdAtLabel}:{' '}
                              <span className="text-secondary">
                                {formatDateTime(
                                  session.createdAt,
                                  locale,
                                  dictionary.account.sessions.neverUsed,
                                )}
                              </span>
                            </span>
                            <span>
                              {dictionary.account.sessions.lastUsedLabel}:{' '}
                              <span className="text-secondary">
                                {formatDateTime(
                                  session.lastUsedAt,
                                  locale,
                                  dictionary.account.sessions.neverUsed,
                                )}
                              </span>
                            </span>
                            <span>
                              {dictionary.account.sessions.expiresAtLabel}:{' '}
                              <span className="text-secondary">
                                {formatDateTime(
                                  session.expiresAt,
                                  locale,
                                  dictionary.account.sessions.neverUsed,
                                )}
                              </span>
                            </span>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isRevoking}
                          className="shrink-0 border-[var(--status-closed)]/35 text-red-200 hover:bg-red-950/50"
                          onClick={() => {
                            void handleRevokeSession(session);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {isRevoking
                            ? dictionary.account.sessions.revoking
                            : dictionary.account.sessions.revokeCta}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </Container>
    </PageHero>
  );
}
