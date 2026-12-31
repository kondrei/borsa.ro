'use client';

import {
  CONDITION_KIND,
  CONDITION_SEVERITIES,
  OverrideConditionRequestSchema,
  type ConditionKind,
  type ConditionSeverity,
  type ConditionSnapshotResponse,
} from '@borsa/shared';
import { RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Badge, Button, FormField, Input, ProblemBanner, StatusBanner } from '@/components/ui';
import {
  ApiProblemError,
  clearAdminConditionOverride,
  refreshAdminConditions,
  setAdminConditionOverride,
} from '@/lib/api';
import type { AdminDashboardLabels, ContentLocale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { normalizeUnknownError } from '../auth/form-errors';

export interface AdminConditionsPanelProps {
  readonly locale: ContentLocale;
  readonly initialItems: readonly ConditionSnapshotResponse[];
  readonly labels: AdminDashboardLabels['conditions'];
  readonly genericError: string;
  readonly requestIdLabel: string;
}

function formatBucharestDate(iso: string, locale: ContentLocale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const tag = locale === 'ro' ? 'ro-RO' : locale === 'it' ? 'it-IT' : 'en-GB';
  return new Intl.DateTimeFormat(tag, {
    timeZone: 'Europe/Bucharest',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function AdminConditionsPanel({
  locale,
  initialItems,
  labels,
  genericError,
  requestIdLabel,
}: Readonly<AdminConditionsPanelProps>): ReactNode {
  const [items, setItems] = useState<readonly ConditionSnapshotResponse[]>(initialItems);
  const [selectedKind, setSelectedKind] = useState<ConditionKind>(CONDITION_KIND.ROAD_PRISLOP);
  const [severity, setSeverity] = useState<ConditionSeverity>('warning');
  const [summaryRo, setSummaryRo] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [summaryIt, setSummaryIt] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [ttlMinutes, setTtlMinutes] = useState('120');
  const [advisoryNote, setAdvisoryNote] = useState('');
  const [temperatureC, setTemperatureC] = useState('');
  const [snowDepthCm, setSnowDepthCm] = useState('');
  const [roadOpen, setRoadOpen] = useState(true);
  const [chainsRequired, setChainsRequired] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [clearingKind, setClearingKind] = useState<ConditionKind | null>(null);
  const [error, setError] = useState<ApiProblemError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const upsertSnapshot = (updated: ConditionSnapshotResponse): void => {
    setItems((prev) => {
      const exists = prev.some((item) => item.kind === updated.kind);
      if (!exists) return [...prev, updated];
      return prev.map((item) => (item.kind === updated.kind ? updated : item));
    });
  };

  const handleRefreshUpstream = async (): Promise<void> => {
    setError(null);
    setNotice(null);
    setIsRefreshing(true);
    try {
      const overview = await refreshAdminConditions({});
      setItems(overview.items);
      setNotice(labels.upstreamRefreshedNotice);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleClearOverride = async (kind: ConditionKind): Promise<void> => {
    setError(null);
    setNotice(null);
    setClearingKind(kind);
    try {
      const updated = await clearAdminConditionOverride(kind);
      upsertSnapshot(updated);
      setNotice(labels.overrideClearedNotice);
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setClearingKind(null);
    }
  };

  const handleSetOverride = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsedMinutes = Number.parseInt(ttlMinutes, 10);
    const ttlSeconds = Number.isFinite(parsedMinutes) ? parsedMinutes * 60 : 3600;

    const payloadFields: Record<string, unknown> = {};
    if (advisoryNote.trim().length > 0) {
      payloadFields['advisoryNote'] = advisoryNote.trim();
    }
    if (selectedKind === CONDITION_KIND.WEATHER && temperatureC.trim().length > 0) {
      payloadFields['temperatureC'] = Number(temperatureC);
    }
    if (selectedKind === CONDITION_KIND.SNOW && snowDepthCm.trim().length > 0) {
      payloadFields['snowDepthCm'] = Number(snowDepthCm);
    }
    if (selectedKind === CONDITION_KIND.ROAD_PRISLOP) {
      payloadFields['roadOpen'] = roadOpen;
      payloadFields['chainsRequired'] = chainsRequired;
    }

    const parsed = OverrideConditionRequestSchema.safeParse({
      severity,
      summaryRo: summaryRo.trim(),
      summaryEn: summaryEn.trim() || null,
      summaryIt: summaryIt.trim() || null,
      overrideReason: overrideReason.trim(),
      ttlSeconds,
      payload: payloadFields,
    });

    if (!parsed.success) {
      setError(
        new ApiProblemError({
          type: 'https://borsa.ro/problems/validation-error',
          title: 'Validation Failed',
          status: 400,
          detail: parsed.error.issues[0]?.message ?? genericError,
          instance: `/api/admin/conditions/${selectedKind}/override`,
          requestId: 'client-validation',
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await setAdminConditionOverride(selectedKind, parsed.data);
      upsertSnapshot(updated);
      setNotice(labels.overrideSetNotice);
      setOverrideReason('');
      setSummaryRo('');
      setSummaryEn('');
      setSummaryIt('');
      setAdvisoryNote('');
    } catch (err: unknown) {
      setError(normalizeUnknownError(err, genericError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary">
              {labels.title}
            </h1>
            <p className="mt-1 text-sm text-secondary">{labels.subtitle}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={() => {
              void handleRefreshUpstream();
            }}
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5', isRefreshing ? 'animate-spin' : undefined)}
              aria-hidden="true"
            />
            {isRefreshing ? labels.refreshingLabel : labels.refreshUpstreamCta}
          </Button>
        </div>
      </div>

      {notice ? <StatusBanner variant="success" message={notice} /> : null}

      <ProblemBanner error={error} fallbackMessage={genericError} requestIdLabel={requestIdLabel} />

      {/* Current Live Snapshots */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.kind}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-5"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-bold text-primary">
                  {labels.kinds[item.kind]}
                </span>
                {item.isManualOverride ? (
                  <Badge variant="warn" dot>
                    {labels.manualOverrideBadge}
                  </Badge>
                ) : item.isStale ? (
                  <Badge variant="closed" dot>
                    {labels.staleBadge}
                  </Badge>
                ) : (
                  <Badge variant="open" dot>
                    {labels.liveBadge}
                  </Badge>
                )}
              </div>

              <p className="text-sm text-secondary">{item.summaryRo}</p>

              <p className="text-xs text-muted tabular-nums">
                {labels.expiresAtLabel}: {formatBucharestDate(item.expiresAt, locale)}
              </p>

              {item.overrideReason ? (
                <p className="rounded-lg bg-amber-950/30 border border-[var(--status-caution)]/30 px-3 py-2 text-xs text-amber-100">
                  {item.overrideReason}
                </p>
              ) : null}
            </div>

            {item.isManualOverride ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={clearingKind === item.kind}
                className="border-[var(--status-closed)]/40 text-red-200 hover:bg-red-950/50"
                onClick={() => {
                  void handleClearOverride(item.kind);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {labels.clearOverrideCta}
              </Button>
            ) : null}
          </article>
        ))}
      </div>

      {/* Set Manual Override Form */}
      <form
        onSubmit={(event) => void handleSetOverride(event)}
        noValidate
        className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-surface)] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[var(--status-caution)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-primary">
            {labels.setOverrideCta}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField id="override-kind" label="Tip condiție">
            <select
              id="override-kind"
              value={selectedKind}
              disabled={isSubmitting}
              onChange={(event) => {
                setSelectedKind(event.target.value as ConditionKind);
              }}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <option value={CONDITION_KIND.WEATHER}>{labels.kinds.weather}</option>
              <option value={CONDITION_KIND.SNOW}>{labels.kinds.snow}</option>
              <option value={CONDITION_KIND.ROAD_PRISLOP}>{labels.kinds.road_prislop}</option>
            </select>
          </FormField>

          <FormField id="override-severity" label={labels.severityLabel}>
            <select
              id="override-severity"
              value={severity}
              disabled={isSubmitting}
              onChange={(event) => {
                setSeverity(event.target.value as ConditionSeverity);
              }}
              className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {CONDITION_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {labels.severities[sev]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="override-ttl" label={labels.ttlMinutesLabel}>
            <Input
              id="override-ttl"
              type="number"
              min={1}
              max={10080}
              value={ttlMinutes}
              disabled={isSubmitting}
              className="tabular-nums"
              onChange={(event) => {
                setTtlMinutes(event.target.value);
              }}
            />
          </FormField>
        </div>

        <FormField id="override-reason" label={labels.overrideReasonLabel} required>
          <Input
            id="override-reason"
            value={overrideReason}
            disabled={isSubmitting}
            placeholder={labels.overrideReasonPlaceholder}
            onChange={(event) => {
              setOverrideReason(event.target.value);
            }}
            required
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField id="override-summary-ro" label={labels.summaryRoLabel} required>
            <Input
              id="override-summary-ro"
              value={summaryRo}
              disabled={isSubmitting}
              onChange={(event) => {
                setSummaryRo(event.target.value);
              }}
              required
            />
          </FormField>

          <FormField id="override-summary-en" label={labels.summaryEnLabel}>
            <Input
              id="override-summary-en"
              value={summaryEn}
              disabled={isSubmitting}
              onChange={(event) => {
                setSummaryEn(event.target.value);
              }}
            />
          </FormField>

          <FormField id="override-summary-it" label={labels.summaryItLabel}>
            <Input
              id="override-summary-it"
              value={summaryIt}
              disabled={isSubmitting}
              onChange={(event) => {
                setSummaryIt(event.target.value);
              }}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {selectedKind === CONDITION_KIND.WEATHER ? (
            <FormField id="override-temp" label={labels.temperatureLabel}>
              <Input
                id="override-temp"
                type="number"
                step="0.5"
                value={temperatureC}
                disabled={isSubmitting}
                className="tabular-nums"
                onChange={(event) => {
                  setTemperatureC(event.target.value);
                }}
              />
            </FormField>
          ) : null}

          {selectedKind === CONDITION_KIND.SNOW ? (
            <FormField id="override-snow" label={labels.snowDepthLabel}>
              <Input
                id="override-snow"
                type="number"
                value={snowDepthCm}
                disabled={isSubmitting}
                className="tabular-nums"
                onChange={(event) => {
                  setSnowDepthCm(event.target.value);
                }}
              />
            </FormField>
          ) : null}

          {selectedKind === CONDITION_KIND.ROAD_PRISLOP ? (
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="inline-flex items-center gap-2 text-sm text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={roadOpen}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setRoadOpen(event.target.checked);
                  }}
                  className="h-4 w-4 accent-[var(--accent-alpine)]"
                />
                <span>{labels.roadOpenLabel}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={chainsRequired}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setChainsRequired(event.target.checked);
                  }}
                  className="h-4 w-4 accent-[var(--accent-alpine)]"
                />
                <span>{labels.chainsRequiredLabel}</span>
              </label>
            </div>
          ) : null}

          <FormField id="override-advisory" label={labels.advisoryNoteLabel}>
            <Input
              id="override-advisory"
              value={advisoryNote}
              disabled={isSubmitting}
              onChange={(event) => {
                setAdvisoryNote(event.target.value);
              }}
            />
          </FormField>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {labels.setOverrideCta}
          </Button>
        </div>
      </form>
    </div>
  );
}
