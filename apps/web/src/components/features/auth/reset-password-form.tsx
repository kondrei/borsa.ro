'use client';

import { ResetPasswordRequestSchema } from '@borsa/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import {
  Button,
  FormField,
  PasswordInput,
  ProblemBanner,
  StatusBanner,
  buttonClassName,
} from '@/components/ui';
import { ApiProblemError, confirmPasswordReset } from '@/lib/api';
import { buildLoginPath } from '@/lib/auth/redirect';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from './form-errors';

export type ResetPasswordFormDictionary = Pick<AuthDictionary, 'common' | 'resetPassword'> & {
  register: Pick<AuthDictionary['register'], 'passwordHint'>;
};

export interface ResetPasswordFormProps {
  locale: ContentLocale;
  dictionary: ResetPasswordFormDictionary;
  token: string | undefined;
}

export function ResetPasswordForm({
  locale,
  dictionary,
  token,
}: Readonly<ResetPasswordFormProps>): ReactNode {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  if (!token || token.trim().length === 0) {
    return (
      <div className="space-y-5">
        <StatusBanner
          variant="warn"
          title={dictionary.resetPassword.missingTokenTitle}
          message={dictionary.resetPassword.missingTokenBody}
        />
        <Link
          href={`/${locale}/auth/forgot-password`}
          className={buttonClassName('primary', 'md', 'w-full')}
        >
          {dictionary.resetPassword.requestNewLinkCta}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = ResetPasswordRequestSchema.safeParse({
      token,
      newPassword,
    });
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSubmitting(true);
    try {
      await confirmPasswordReset(parsed.data);
      setCompleted(true);
      router.replace(buildLoginPath(locale, { notice: 'password_reset' }));
      router.refresh();
    } catch (error: unknown) {
      const problem = normalizeUnknownError(error, dictionary.common.genericError);
      setSubmitError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (completed) {
    return (
      <StatusBanner
        variant="success"
        title={dictionary.resetPassword.successTitle}
        message={dictionary.resetPassword.successBody}
      />
    );
  }

  return (
    <div className="space-y-5">
      <ProblemBanner
        error={submitError}
        fallbackMessage={dictionary.common.genericError}
        requestIdLabel={dictionary.common.requestIdLabel}
        rateLimitPrefix={dictionary.common.rateLimitPrefix}
        rateLimitSecondsSuffix={dictionary.common.rateLimitSecondsSuffix}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="reset-new-password"
          label={dictionary.common.newPasswordLabel}
          error={fieldErrors['newPassword'] ?? fieldErrors['token']}
          hint={dictionary.register.passwordHint}
          required
        >
          <PasswordInput
            id="reset-new-password"
            name="newPassword"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
            }}
            placeholder={dictionary.common.passwordPlaceholder}
            showLabel={dictionary.common.showPasswordLabel}
            hideLabel={dictionary.common.hidePasswordLabel}
            hasError={Boolean(fieldErrors['newPassword'] ?? fieldErrors['token'])}
            aria-describedby={
              fieldErrors['newPassword'] ? 'reset-new-password-error' : 'reset-new-password-hint'
            }
            disabled={isSubmitting}
            required
          />
        </FormField>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? dictionary.common.submitting : dictionary.resetPassword.submitCta}
        </Button>
      </form>
    </div>
  );
}
