'use client';

import { ForgotPasswordRequestSchema } from '@borsa/shared';
import Link from 'next/link';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Button, FormField, Input, ProblemBanner, StatusBanner } from '@/components/ui';
import { ApiProblemError, requestPasswordReset } from '@/lib/api';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from './form-errors';

export type ForgotPasswordFormDictionary = Pick<AuthDictionary, 'common' | 'forgotPassword'>;

export interface ForgotPasswordFormProps {
  locale: ContentLocale;
  dictionary: ForgotPasswordFormDictionary;
}

export function ForgotPasswordForm({
  locale,
  dictionary,
}: Readonly<ForgotPasswordFormProps>): ReactNode {
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<ApiProblemError | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = ForgotPasswordRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSubmitting(true);
    try {
      await requestPasswordReset(parsed.data);
      setSubmitted(true);
    } catch (error: unknown) {
      const problem = normalizeUnknownError(error, dictionary.common.genericError);
      setSubmitError(problem);
      setFieldErrors(problemToFieldErrors(problem));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-5">
        <StatusBanner
          variant="success"
          title={dictionary.forgotPassword.successTitle}
          message={dictionary.forgotPassword.successBody}
        />
        <Link
          href={`/${locale}/auth/login`}
          className="inline-flex w-full items-center justify-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {dictionary.common.backToLogin}
        </Link>
      </div>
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
          id="forgot-email"
          label={dictionary.common.emailLabel}
          error={fieldErrors['email']}
          required
        >
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            placeholder={dictionary.common.emailPlaceholder}
            hasError={Boolean(fieldErrors['email'])}
            aria-describedby={fieldErrors['email'] ? 'forgot-email-error' : undefined}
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
          {isSubmitting ? dictionary.common.submitting : dictionary.forgotPassword.submitCta}
        </Button>
      </form>

      <p className="text-center text-sm text-secondary">
        <Link
          href={`/${locale}/auth/login`}
          className="rounded font-medium text-[var(--accent-alpine)] transition-colors hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {dictionary.common.backToLogin}
        </Link>
      </p>
    </div>
  );
}
