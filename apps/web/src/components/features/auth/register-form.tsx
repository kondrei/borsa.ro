'use client';

import { RegisterRequestSchema } from '@borsa/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Button, FormField, Input, PasswordInput, ProblemBanner } from '@/components/ui';
import { ApiProblemError, registerAccount } from '@/lib/api';
import { sanitizeNextPath } from '@/lib/auth/redirect';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { useAuth } from './auth-provider';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from './form-errors';

export type RegisterFormDictionary = Pick<AuthDictionary, 'common' | 'register'>;

export interface RegisterFormProps {
  locale: ContentLocale;
  dictionary: RegisterFormDictionary;
  nextPath?: string | undefined;
}

export function RegisterForm({
  locale,
  dictionary,
  nextPath,
}: Readonly<RegisterFormProps>): ReactNode {
  const router = useRouter();
  const { setUser } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = RegisterRequestSchema.safeParse({
      displayName,
      email,
      password,
    });
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerAccount(parsed.data);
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
          id="register-display-name"
          label={dictionary.common.displayNameLabel}
          error={fieldErrors['displayName']}
          required
        >
          <Input
            id="register-display-name"
            name="displayName"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
            }}
            placeholder={dictionary.common.displayNamePlaceholder}
            hasError={Boolean(fieldErrors['displayName'])}
            aria-describedby={
              fieldErrors['displayName'] ? 'register-display-name-error' : undefined
            }
            disabled={isSubmitting}
            required
          />
        </FormField>

        <FormField
          id="register-email"
          label={dictionary.common.emailLabel}
          error={fieldErrors['email']}
          required
        >
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            placeholder={dictionary.common.emailPlaceholder}
            hasError={Boolean(fieldErrors['email'])}
            aria-describedby={fieldErrors['email'] ? 'register-email-error' : undefined}
            disabled={isSubmitting}
            required
          />
        </FormField>

        <FormField
          id="register-password"
          label={dictionary.common.passwordLabel}
          error={fieldErrors['password']}
          hint={dictionary.register.passwordHint}
          required
        >
          <PasswordInput
            id="register-password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            placeholder={dictionary.common.passwordPlaceholder}
            showLabel={dictionary.common.showPasswordLabel}
            hideLabel={dictionary.common.hidePasswordLabel}
            hasError={Boolean(fieldErrors['password'])}
            aria-describedby={
              fieldErrors['password'] ? 'register-password-error' : 'register-password-hint'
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
          {isSubmitting ? dictionary.common.submitting : dictionary.register.submitCta}
        </Button>
      </form>

      <p className="pt-1 text-center text-sm text-secondary">
        {dictionary.register.hasAccountPrompt}{' '}
        <Link
          href={`/${locale}/auth/login`}
          className="rounded font-medium text-[var(--accent-alpine)] transition-colors hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {dictionary.register.loginLink}
        </Link>
      </p>
    </div>
  );
}
