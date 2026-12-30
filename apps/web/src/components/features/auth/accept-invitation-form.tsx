'use client';

import { AcceptInvitationRequestSchema } from '@borsa/shared';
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
  buttonClassName,
} from '@/components/ui';
import { ApiProblemError, acceptUserInvitation } from '@/lib/api';
import type { AuthDictionary } from '@/lib/i18n/auth-dictionary';
import type { ContentLocale } from '@/lib/i18n/config';
import { useAuth } from './auth-provider';
import {
  normalizeUnknownError,
  problemToFieldErrors,
  zodIssuesToFieldErrors,
  type FieldErrorMap,
} from './form-errors';

export type AcceptInvitationFormDictionary = Pick<AuthDictionary, 'common' | 'acceptInvitation'> & {
  register: Pick<AuthDictionary['register'], 'passwordHint'>;
};

export interface AcceptInvitationFormProps {
  locale: ContentLocale;
  dictionary: AcceptInvitationFormDictionary;
  token: string | undefined;
}

export function AcceptInvitationForm({
  locale,
  dictionary,
  token,
}: Readonly<AcceptInvitationFormProps>): ReactNode {
  const router = useRouter();
  const { setUser } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [submitError, setSubmitError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!token || token.trim().length === 0) {
    return (
      <div className="space-y-5">
        <StatusBanner
          variant="warn"
          title={dictionary.acceptInvitation.missingTokenTitle}
          message={dictionary.acceptInvitation.missingTokenBody}
        />
        <Link href={`/${locale}/auth/login`} className={buttonClassName('outline', 'md', 'w-full')}>
          {dictionary.common.backToLogin}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const trimmedName = displayName.trim();
    const candidate =
      trimmedName.length > 0 ? { token, password, displayName: trimmedName } : { token, password };

    const parsed = AcceptInvitationRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFieldErrors(zodIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await acceptUserInvitation(parsed.data);
      setUser(result.user);
      router.replace(`/${locale}/account`);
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
          id="invite-display-name"
          label={dictionary.common.displayNameLabel}
          error={fieldErrors['displayName']}
          hint={dictionary.acceptInvitation.displayNameOptionalHint}
        >
          <Input
            id="invite-display-name"
            name="displayName"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
            }}
            placeholder={dictionary.common.displayNamePlaceholder}
            hasError={Boolean(fieldErrors['displayName'])}
            disabled={isSubmitting}
          />
        </FormField>

        <FormField
          id="invite-password"
          label={dictionary.common.passwordLabel}
          error={fieldErrors['password'] ?? fieldErrors['token']}
          hint={dictionary.register.passwordHint}
          required
        >
          <PasswordInput
            id="invite-password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            placeholder={dictionary.common.passwordPlaceholder}
            showLabel={dictionary.common.showPasswordLabel}
            hideLabel={dictionary.common.hidePasswordLabel}
            hasError={Boolean(fieldErrors['password'] ?? fieldErrors['token'])}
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
          {isSubmitting ? dictionary.common.submitting : dictionary.acceptInvitation.submitCta}
        </Button>
      </form>
    </div>
  );
}
