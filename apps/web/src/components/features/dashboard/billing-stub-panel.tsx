'use client';

import type { PlanResponse, SubscriptionResponse } from '@borsa/shared';
import { CreditCard, Info, ShieldAlert } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, ProblemBanner } from '@/components/ui';
import { ApiProblemError, fetchBillingPlans, fetchMyBillingSubscriptions } from '@/lib/api';
import type { BillingDashboardLabels, ContentLocale } from '@/lib/i18n';
import { normalizeUnknownError } from '../auth/form-errors';

export interface BillingStubPanelProps {
  readonly locale: ContentLocale;
  readonly labels: BillingDashboardLabels;
}

function formatMinorAmount(amountMinor: number, currency: string, locale: ContentLocale): string {
  const tag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.NumberFormat(tag, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(iso: string | null, locale: ContentLocale): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const tag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.DateTimeFormat(tag, {
    timeZone: 'Europe/Bucharest',
    dateStyle: 'medium',
  }).format(date);
}

export function BillingStubPanel({ locale, labels }: Readonly<BillingStubPanelProps>): ReactNode {
  const [plans, setPlans] = useState<readonly PlanResponse[]>([]);
  const [subscriptions, setSubscriptions] = useState<readonly SubscriptionResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBackendUnavailable, setIsBackendUnavailable] = useState(false);
  const [error, setError] = useState<ApiProblemError | null>(null);

  useEffect(() => {
    let active = true;

    const load = async (): Promise<void> => {
      setIsLoading(true);
      setIsBackendUnavailable(false);
      setError(null);
      try {
        const [plansResult, subsResult] = await Promise.all([
          fetchBillingPlans(),
          fetchMyBillingSubscriptions(),
        ]);
        if (!active) return;
        setPlans(plansResult.items);
        setSubscriptions(subsResult.items);
      } catch (err: unknown) {
        if (!active) return;
        if (err instanceof ApiProblemError && (err.status === 404 || err.status === 503)) {
          setIsBackendUnavailable(true);
        } else {
          setError(normalizeUnknownError(err, labels.genericError));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [labels.genericError]);

  const subBadgeVariant = (status: SubscriptionResponse['status']) => {
    if (status === 'active') return 'open';
    if (status === 'pending' || status === 'past_due') return 'warn';
    if (status === 'canceled' || status === 'expired') return 'closed';
    return 'neutral';
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl">
        <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
          {labels.title}
        </h1>
        <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
      </div>

      {/* Preview Stub Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--accent-alpine)]/35 bg-sky-950/30 p-4 text-sm text-sky-100">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-alpine)]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-primary">{labels.stubBannerTitle}</p>
          <p className="text-xs leading-relaxed text-secondary">{labels.stubBannerBody}</p>
        </div>
      </div>

      {isBackendUnavailable ? (
        <div className="rounded-2xl border border-[var(--status-caution)]/40 bg-amber-950/30 p-6 text-center space-y-2">
          <ShieldAlert
            className="mx-auto h-7 w-7 text-[var(--status-caution)]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-primary">
            {labels.unavailableTitle}
          </h2>
          <p className="mx-auto max-w-lg text-sm text-secondary">{labels.unavailableBody}</p>
        </div>
      ) : (
        <>
          <ProblemBanner
            error={error}
            fallbackMessage={labels.genericError}
            requestIdLabel={labels.requestIdLabel}
          />

          {/* Plans */}
          <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-primary">
              {labels.plansSectionTitle}
            </h2>

            {isLoading ? (
              <p className="py-6 text-center text-sm text-muted">…</p>
            ) : plans.length === 0 ? (
              <p className="text-sm text-muted">{labels.emptyPlans}</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {plans.map((plan) => (
                  <article
                    key={plan.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/65 p-5"
                  >
                    <div className="space-y-2">
                      <Badge variant="alpine">{labels.targets[plan.target]}</Badge>
                      <h3 className="font-display text-lg font-bold text-primary">{plan.name}</h3>
                      {plan.description ? (
                        <p className="text-xs leading-relaxed text-secondary">{plan.description}</p>
                      ) : null}
                      <div className="pt-2">
                        <span className="font-display text-2xl font-bold text-primary tabular-nums">
                          {formatMinorAmount(plan.amountMinor, plan.currency, locale)}
                        </span>{' '}
                        <span className="text-xs text-muted">
                          {labels.intervals[plan.interval]}
                        </span>
                        <p className="mt-1 text-[11px] text-muted tabular-nums">
                          {labels.vatIncludedLabel} {(plan.vatRateBps / 100).toFixed(0)}%
                        </p>
                      </div>
                    </div>

                    <Button type="button" variant="outline" size="sm" disabled className="w-full">
                      <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                      {labels.stubCheckoutDisabledCta}
                    </Button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* User Subscriptions */}
          <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-primary">
              {labels.subscriptionsSectionTitle}
            </h2>

            {!isLoading && subscriptions.length === 0 ? (
              <p className="text-sm text-muted">{labels.emptySubscriptions}</p>
            ) : (
              <ul className="space-y-3">
                {subscriptions.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/55 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-primary">
                          {sub.planName ?? sub.planCode ?? `Plan #${sub.planId}`}
                        </span>
                        <Badge variant={subBadgeVariant(sub.status)} dot>
                          {labels.subscriptionStatuses[sub.status]}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted tabular-nums">
                        {labels.providerLabel}: {sub.provider} · {labels.periodEndLabel}:{' '}
                        {formatDate(sub.currentPeriodEnd, locale)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
