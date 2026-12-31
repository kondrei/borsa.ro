'use client';

import {
  NEWSLETTER_CONSENT_SOURCE,
  NEWSLETTER_TOPIC,
  NEWSLETTER_TOPICS,
  SUBSCRIBER_STATUS,
  SubscribeNewsletterRequestSchema,
  type NewsletterActionResponse,
  type NewsletterConsentSource,
  type NewsletterTopic,
} from '@borsa/shared';
import { Mail } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button, Input, ProblemBanner, StatusBanner } from '@/components/ui';
import { ApiProblemError, subscribeToNewsletter } from '@/lib/api';
import type { ContentLocale } from '@/lib/i18n/config';
import type { NewsletterDictionary } from '@/lib/i18n/newsletter-dictionary';

export interface NewsletterSignupWidgetLabels {
  readonly signup: NewsletterDictionary['signup'];
  readonly topics: NewsletterDictionary['topics'];
}

export interface NewsletterSignupWidgetProps {
  readonly locale: ContentLocale;
  readonly consentSource?: NewsletterConsentSource | undefined;
  readonly labels: NewsletterSignupWidgetLabels;
}

export function NewsletterSignupWidget({
  locale,
  consentSource = NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
  labels,
}: Readonly<NewsletterSignupWidgetProps>): ReactNode {
  const [email, setEmail] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<readonly NewsletterTopic[]>([
    NEWSLETTER_TOPIC.WEEKLY_DIGEST,
  ]);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<NewsletterActionResponse | null>(null);

  const toggleTopic = (topic: NewsletterTopic): void => {
    setSelectedTopics((prev) => {
      if (prev.includes(topic)) {
        return prev.length > 1 ? prev.filter((item) => item !== topic) : prev;
      }
      return [...prev, topic];
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setValidationError(null);
    setApiError(null);

    const parsed = SubscribeNewsletterRequestSchema.safeParse({
      email,
      locale,
      consentSource,
      consentAccepted,
      topics: [...selectedTopics],
    });

    if (!parsed.success) {
      setValidationError(labels.signup.validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await subscribeToNewsletter(parsed.data);
      setResult(response);
      setEmail('');
    } catch (error: unknown) {
      if (error instanceof ApiProblemError) {
        setApiError(error);
      } else {
        setValidationError(labels.signup.validationError);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="alpine-glass rounded-2xl p-4 sm:p-5">
      <div className="flex items-center gap-2 text-primary">
        <Mail className="h-4 w-4 text-[var(--accent-alpine)]" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold">{labels.signup.title}</h3>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">{labels.signup.subtitle}</p>

      {result ? (
        <div className="mt-3">
          <StatusBanner
            variant="success"
            title={
              result.status === SUBSCRIBER_STATUS.CONFIRMED
                ? labels.signup.alreadyConfirmedTitle
                : labels.signup.pendingTitle
            }
            message={
              result.status === SUBSCRIBER_STATUS.CONFIRMED
                ? labels.signup.alreadyConfirmedDetail
                : labels.signup.pendingDetail
            }
          />
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-3 space-y-3">
          {apiError ? (
            <ProblemBanner
              error={apiError}
              requestIdLabel="Request ID"
              rateLimitPrefix="Retry in"
              rateLimitSecondsSuffix="s"
            />
          ) : null}
          {validationError ? <StatusBanner variant="error" message={validationError} /> : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="footer-newsletter-email" className="sr-only">
              {labels.signup.emailLabel}
            </label>
            <Input
              id="footer-newsletter-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
              placeholder={labels.signup.emailPlaceholder}
              className="h-10 text-xs"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="h-10 shrink-0 rounded-xl"
            >
              {isSubmitting ? labels.signup.submittingButton : labels.signup.submitButton}
            </Button>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-[11px] font-medium text-secondary">
              {labels.signup.topicsLabel}
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {NEWSLETTER_TOPICS.map((topic) => {
                const checked = selectedTopics.includes(topic);
                return (
                  <label
                    key={topic}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-950/50 px-2 py-1 text-[11px] text-secondary cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        toggleTopic(topic);
                      }}
                      className="h-3.5 w-3.5 rounded border-white/25 bg-slate-950 text-sky-400"
                    />
                    <span>{labels.topics[topic]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="flex items-start gap-2 text-[11px] leading-snug text-muted cursor-pointer">
            <input
              id="footer-newsletter-consent"
              type="checkbox"
              checked={consentAccepted}
              onChange={(event) => {
                setConsentAccepted(event.target.checked);
              }}
              className="mt-0.5 h-3.5 w-3.5 rounded border-white/25 bg-slate-950 text-sky-400"
            />
            <span>{labels.signup.consentLabel}</span>
          </label>
        </form>
      )}
    </div>
  );
}
