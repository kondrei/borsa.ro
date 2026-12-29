import type { ConditionOverviewResponse, ConditionSnapshotResponse } from '@borsa/shared';
import { AlertTriangle, Clock, CloudSun, MountainSnow, Route, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { GlassPanel } from '@/components/ui/glass-panel';
import type { ContentLocale, ShellDictionary } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import {
  ConditionStatusDot,
  STATUS_TEXT_CLASS,
  StaleConditionBadge,
} from './condition-status-badge';
import {
  formatBucharestTimestamp,
  getLocalizedConditionSummary,
  getLocalizedStatusLabel,
  resolveVisualStatus,
} from './format-condition';

export interface ConditionsDetailGridProps {
  overview: ConditionOverviewResponse | null;
  locale: ContentLocale;
  dictionary: ShellDictionary;
}

interface MetricRow {
  label: string;
  value: string;
}

function extractMetricRows(
  snapshot: ConditionSnapshotResponse,
  dictionary: ShellDictionary,
): MetricRow[] {
  const { payload } = snapshot;
  const { metrics } = dictionary.conditions;
  const rows: MetricRow[] = [];

  if (typeof payload.temperatureC === 'number') {
    rows.push({ label: metrics.temperature, value: `${Math.round(payload.temperatureC)}°C` });
  }
  if (typeof payload.feelsLikeC === 'number') {
    rows.push({ label: metrics.feelsLike, value: `${Math.round(payload.feelsLikeC)}°C` });
  }
  if (typeof payload.windKph === 'number') {
    rows.push({ label: metrics.wind, value: `${Math.round(payload.windKph)} km/h` });
  }
  if (typeof payload.precipitationMm === 'number') {
    rows.push({ label: metrics.precipitation, value: `${payload.precipitationMm} mm` });
  }
  if (typeof payload.snowDepthCm === 'number') {
    rows.push({ label: metrics.snowDepth, value: `${Math.round(payload.snowDepthCm)} cm` });
  }
  if (typeof payload.slopesOpen === 'number' && typeof payload.slopesTotal === 'number') {
    rows.push({
      label: metrics.slopesOpen,
      value: `${payload.slopesOpen} / ${payload.slopesTotal}`,
    });
  }
  if (typeof payload.roadOpen === 'boolean') {
    rows.push({
      label: metrics.roadState,
      value: payload.roadOpen
        ? dictionary.conditions.status.open
        : dictionary.conditions.status.closed,
    });
  }
  if (typeof payload.chainsRequired === 'boolean') {
    rows.push({
      label: metrics.chainsRequired,
      value: payload.chainsRequired ? metrics.yes : metrics.no,
    });
  }
  if (typeof payload.visibilityMeters === 'number') {
    const km =
      payload.visibilityMeters >= 1000
        ? `${(payload.visibilityMeters / 1000).toFixed(1)} km`
        : `${payload.visibilityMeters} m`;
    rows.push({ label: metrics.visibility, value: km });
  }

  return rows;
}

function KindIcon({ kind }: Readonly<{ kind: ConditionSnapshotResponse['kind'] }>): ReactNode {
  if (kind === 'road_prislop') {
    return <Route className="h-5 w-5 text-[var(--accent-alpine)]" aria-hidden="true" />;
  }
  if (kind === 'snow') {
    return <MountainSnow className="h-5 w-5 text-[var(--accent-alpine)]" aria-hidden="true" />;
  }
  return <CloudSun className="h-5 w-5 text-[var(--accent-alpine)]" aria-hidden="true" />;
}

const KIND_ORDER: readonly ConditionSnapshotResponse['kind'][] = [
  'road_prislop',
  'snow',
  'weather',
];

export function ConditionsDetailGrid({
  overview,
  locale,
  dictionary,
}: Readonly<ConditionsDetailGridProps>): ReactNode {
  if (!overview || overview.items.length === 0) {
    return (
      <GlassPanel padding="lg" className="border-amber-400/20">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/15 text-[var(--status-warn)]"
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-primary">
              {dictionary.conditions.unavailableTitle}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-secondary">
              {dictionary.conditions.unavailableDetail}
            </p>
          </div>
        </div>
      </GlassPanel>
    );
  }

  const orderedSnapshots = [...overview.items].sort(
    (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>{dictionary.conditions.timezoneLabel}</span>
        </span>
        <span className="tabular-nums">
          {dictionary.conditions.updatedAtLabel}:{' '}
          {formatBucharestTimestamp(overview.generatedAt, locale)}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {orderedSnapshots.map((snapshot) => {
          const status = resolveVisualStatus(snapshot);
          const metrics = extractMetricRows(snapshot, dictionary);
          const summary = getLocalizedConditionSummary(snapshot, locale);

          return (
            <GlassPanel key={snapshot.id} padding="lg" className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ConditionStatusDot status={status} />
                    <div>
                      <div className="flex items-center gap-2">
                        <KindIcon kind={snapshot.kind} />
                        <h2 className="font-display text-base font-semibold tracking-tight text-primary">
                          {dictionary.conditions.kinds[snapshot.kind].title}
                        </h2>
                      </div>
                      <p
                        className={cn(
                          'mt-0.5 text-xs font-bold uppercase tracking-wider',
                          STATUS_TEXT_CLASS[status],
                        )}
                      >
                        {getLocalizedStatusLabel(snapshot.kind, status, dictionary)} ·{' '}
                        {dictionary.conditions.severity[snapshot.severity]}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {snapshot.isStale ? (
                    <StaleConditionBadge label={dictionary.conditions.staleBadge} />
                  ) : null}
                  {snapshot.isManualOverride ? (
                    <Badge variant="alpine">{dictionary.conditions.manualOverrideBadge}</Badge>
                  ) : null}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#E2E8F0]">{summary}</p>

                {snapshot.payload.advisoryNote ? (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{snapshot.payload.advisoryNote}</span>
                  </div>
                ) : null}

                {snapshot.isManualOverride && snapshot.overrideReason ? (
                  <p className="mt-3 text-xs text-sky-200/90">
                    <span className="font-semibold">
                      {dictionary.conditions.overrideReasonLabel}:
                    </span>{' '}
                    {snapshot.overrideReason}
                  </p>
                ) : null}

                {metrics.length > 0 ? (
                  <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                    {metrics.map((row) => (
                      <div key={row.label} className="rounded-xl bg-white/[0.03] px-3 py-2">
                        <dt className="text-[11px] font-medium text-muted">{row.label}</dt>
                        <dd className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-muted tabular-nums">
                <span>
                  {dictionary.conditions.updatedAtLabel}:{' '}
                  {formatBucharestTimestamp(snapshot.fetchedAt, locale)}
                </span>
                <span>
                  {dictionary.conditions.expiresAtLabel}:{' '}
                  {formatBucharestTimestamp(snapshot.expiresAt, locale)}
                </span>
              </div>
            </GlassPanel>
          );
        })}
      </div>
    </div>
  );
}
