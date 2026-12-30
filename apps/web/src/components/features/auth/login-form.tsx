'use client';

import { LoginRequestSchema, OAUTH_PROVIDER, type OAuthProvider } from '@borsa/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import {
  Button,
  FormField,
  Input,
  PasswordInput,
  ProblemBanner,
  StatusBanner,
} from '@/components/ui';
import { ApiProblemError, loginWithEmail } from '@/lib/api';
import { sanitizeNextPath, type AuthNoticeCode } from '@/lib/auth/redirect';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { useAuth } from './auth-provider';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from './form-errors';

export type LoginFormDictionary = Pick<AuthDictionary, 'common' | 'notices' | 'login'>;

export interface LoginFormProps {
  locale: ContentLocale;
  dictionary: LoginFormDictionary;
  nextPath?: string | undefined;
  notice?: AuthNoticeCode | undefined;
  oauthStatuses: Record<OAuthProvider, boolean>;
}

export function LoginForm({
  locale,
  dictionary,
  nextPath,
  notice,
  oauthStatuses,
}: Readonly<LoginFormProps>): ReactNode {
  const router = useRouter();
  const { setUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const googleConfigured = oauthStatuses[OAUTH_PROVIDER.GOOGLE];
  const facebookConfigured = oauthStatuses[OAUTH_PROVIDER.FACEBOOK];
  const anyOAuthConfigured = googleConfigured || facebookConfigured;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginWithEmail(parsed.data);
      setUser(result.user);
      const target = sanitizeNextPath(nextPath, `/${locale}/account`);
      router.replace(target);
      router.refresh();
    } catch (error: unknown) {
      const problem = normalizeUnknownError(error, dictionary.common.genericError);
      setSubmitError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSubmitting(false);
    }
  };

  const noticeVariant =
    notice === 'account_suspended'
      ? 'error'
      : notice === 'session_revoked' || notice === 'session_expired'
        ? 'warn'
        : notice === 'password_reset' || notice === 'email_verified'
          ? 'success'
          : 'info';

  const fallbackErrorMessage =
    submitError?.status === 403
      ? dictionary.login.suspendedFallback
      : submitError?.status === 401
        ? dictionary.login.invalidCredentialsFallback
        : dictionary.common.genericError;

  return (
    <div className="space-y-5">
      {notice ? (
        <StatusBanner variant={noticeVariant} message={dictionary.notices[notice]} />
      ) : null}

      <ProblemBanner
        error={submitError}
        fallbackMessage={fallbackErrorMessage}
        requestIdLabel={dictionary.common.requestIdLabel}
        rateLimitPrefix={dictionary.common.rateLimitPrefix}
        rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="login-email"
          label={dictionary.common.emailLabel}
          error={fieldErrors['email']}
          required
        >
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            placeholder={dictionary.common.emailPlaceholder}
            hasError={Boolean(fieldErrors['email'])}
            aria-describedby={fieldErrors['email'] ? 'login-email-error' : undefined}
            disabled={isSubmitting}
            required
          />
        </FormField>

        <FormField
          id="login-password"
          label={dictionary.common.passwordLabel}
          error={fieldErrors['password']}
          required
        >
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            placeholder={dictionary.common.passwordPlaceholder}
            showLabel={dictionary.common.showPasswordLabel}
            hideLabel={dictionary.common.hidePasswordLabel}
            hasError={Boolean(fieldErrors['password'])}
            aria-describedby={fieldErrors['password'] ? 'login-password-error' : undefined}
            disabled={isSubmitting}
            required
          />
        </FormField>

        <div className="flex justify-end">
          <Link
            href={`/${locale}/auth/forgot-password`}
            className="rounded text-xs font-medium text-[var(--accent-alpine)] transition-colors hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {dictionary.login.forgotPasswordLink}
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? dictionary.common.submitting : dictionary.login.submitCta}
        </Button>
      </form>

      <div className="relative py-1">
        <div aria-hidden="true" className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/10" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-[var(--bg-surface)] px-3 text-muted">
            {dictionary.common.oauthDivider}
          </span>
        </div>
      </div>

      {anyOAuthConfigured ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={!googleConfigured || isSubmitting}
            onClick={() => {
              router.push(`/${locale}/auth/oauth/${OAUTH_PROVIDER.GOOGLE}/callback`);
            }}
            className="w-full"
          >
            {dictionary.common.oauthContinueGoogle}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={!facebookConfigured || isSubmitting}
            onClick={() => {
              router.push(`/${locale}/auth/oauth/${OAUTH_PROVIDER.FACEBOOK}/callback`);
            }}
            className="w-full"
          >
            {dictionary.common.oauthContinueFacebook}
          </Button>
        </div>
      ) : (
        <p className="rounded-xl border border-white/8 bg-[var(--bg-canvas)]/50 px-3.5 py-2.5 text-center text-xs text-muted">
          {dictionary.common.oauthUnavailableNote}
        </p>
      )}

      <p className="pt-1 text-center text-sm text-secondary">
        {dictionary.login.noAccountPrompt}{' '}
        <Link
          href={`/${locale}/auth/register`}
          className="rounded font-medium text-[var(--accent-alpine)] transition-colors hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {dictionary.login.registerLink}
        </Link>
      </p>
    </div>
  );
}
