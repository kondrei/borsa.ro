'use client';

import {
  CONTENT_LOCALES,
  NEWSLETTER_TOPICS,
  UpdateNewsletterPreferencesRequestSchema,
  type ContentLocale,
  type NewsletterTopic,
  type SubscriberResponse,
} from '@borsa/shared';
import Link from 'next/link';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button, ProblemBanner, StatusBanner, buttonClassName } from '@/components/ui';
import { ApiProblemError, updateNewsletterPreferences } from '@/lib/api';
import type { NewsletterDictionary } from '@/lib/i18n/newsletter-dictionary';

export interface NewsletterPreferencesLabels {
  readonly preferences: NewsletterDictionary['preferences'];
  readonly topics: NewsletterDictionary['topics'];
  readonly topicDescriptions: NewsletterDictionary['topicDescriptions'];
  readonly localeNames: Readonly<Record<ContentLocale, string>>;
}

export interface NewsletterPreferencesClientProps {
  readonly locale: ContentLocale;
  readonly token: string | null;
  readonly labels: NewsletterPreferencesLabels;
}

export function NewsletterPreferencesClient({
  locale,
  token,
  labels,
}: Readonly<NewsletterPreferencesClientProps>): ReactNode {
  const [preferredLocale, setPreferredLocale] = useState<ContentLocale>(locale);
  const [topicState, setTopicState] = useState<Record<NewsletterTopic, boolean>>({
    weekly_digest: true,
    events_weekend: true,
    conditions_alerts: true,
    local_deals: false,
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);
  const [savedSubscriber, setSavedSubscriber] = useState<SubscriberResponse | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const hasValidToken = Boolean(token && token.trim().length >= 16);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!token) {
      return;
    }

    setValidationError(null);
    setApiError(null);
    setSavedSubscriber(null);

    const parsed = UpdateNewsletterPreferencesRequestSchema.safeParse({
      token: token.trim(),
      locale: preferredLocale,
      preferences: NEWSLETTER_TOPICS.map((topic) => ({
        topic,
        enabled: topicState[topic],
      })),
    });

    if (!parsed.success) {
      setValidationError(labels.preferences.validationError);
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateNewsletterPreferences(parsed.data);
      setSavedSubscriber(updated);
      const nextState: Record<NewsletterTopic, boolean> = { ...topicState };
      for (const pref of updated.preferences) {
        nextState[pref.topic] = pref.enabled;
      }
      setTopicState(nextState);
      setPreferredLocale(updated.locale);
    } catch (error: unknown) {
      if (error instanceof ApiProblemError) {
        setApiError(error);
      } else {
        setValidationError(labels.preferences.validationError);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl sm:p-8">
      <h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">
        {labels.preferences.title}
      </h1>
      <p className="mt-2 text-sm text-secondary">{labels.preferences.subtitle}</p>

      {!hasValidToken ? (
        <div className="mt-5 space-y-4">
          <StatusBanner
            variant="error"
            title={labels.preferences.missingTokenTitle}
            message={labels.preferences.missingTokenDetail}
          />
          <Link href={`/${locale}`} className={buttonClassName('primary', 'md')}>
            {labels.preferences.backHomeCta}
          </Link>
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-6">
          {apiError ? (
            <ProblemBanner
              error={apiError}
              requestIdLabel="Request ID"
              rateLimitPrefix="Retry in"
              rateLimitSecondsSuffix="s"
            />
          ) : null}
          {validationError ? <StatusBanner variant="error" message={validationError} /> : null}
          {savedSubscriber ? (
            <StatusBanner
              variant="success"
              title={labels.preferences.savedTitle}
              message={labels.preferences.savedDetail}
            />
          ) : null}

          <div className="space-y-2">
            <label
              htmlFor="newsletter-preferred-locale"
              className="block text-sm font-medium text-primary"
            >
              {labels.preferences.localeLabel}
            </label>
            <select
              id="newsletter-preferred-locale"
              value={preferredLocale}
              onChange={(event) => {
                setPreferredLocale(event.target.value as ContentLocale);
              }}
              className="h-11 w-full max-w-xs rounded-xl border border-white/15 bg-slate-950/75 px-3.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
            >
              {CONTENT_LOCALES.map((loc) => (
                <option key={loc} value={loc} className="bg-slate-950">
                  {labels.localeNames[loc]}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-primary">
              {labels.preferences.topicsLabel}
            </legend>
            <div className="space-y-2.5">
              {NEWSLETTER_TOPICS.map((topic) => (
                <label
                  key={topic}
                  className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-950/45 p-3.5 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={topicState[topic]}
                    onChange={(event) => {
                      setTopicState((prev) => ({
                        ...prev,
                        [topic]: event.target.checked,
                      }));
                    }}
                    className="mt-1 h-4 w-4 rounded border-white/25 bg-slate-950 text-sky-400"
                  />
                  <div>
                    <div className="text-sm font-medium text-primary">{labels.topics[topic]}</div>
                    <p className="mt-0.5 text-xs text-muted">{labels.topicDescriptions[topic]}</p>
                  </div>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <Link
              href={`/${locale}/newsletter/unsubscribe?token=${encodeURIComponent(token?.trim() ?? '')}`}
              className="text-xs text-muted underline underline-offset-4 hover:text-primary"
            >
              {labels.preferences.unsubscribeLinkLabel}
            </Link>

            <div className="flex flex-wrap gap-2">
              <Link href={`/${locale}`} className={buttonClassName('outline', 'md')}>
                {labels.preferences.backHomeCta}
              </Link>
              <Button type="submit" variant="primary" size="md" disabled={isSaving}>
                {isSaving ? labels.preferences.savingButton : labels.preferences.saveButton}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
