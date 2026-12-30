import type { ConditionOverviewResponse, ConditionSnapshotResponse } from '@borsa/shared';
import { AlertTriangle, Snowflake } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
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
  formatCompactConditionMetric,
  getLocalizedStatusLabel,
  resolveVisualStatus,
} from './format-condition';

export interface ConditionsStripProps {
  overview: ConditionOverviewResponse | null;
  locale: ContentLocale;
  dictionary: ShellDictionary;
}

const WEATHER_THUMB_SRC = '/images/weather-live-thumb.jpg';

function findByKind(
  items: readonly ConditionSnapshotResponse[],
  kind: ConditionSnapshotResponse['kind'],
): ConditionSnapshotResponse | undefined {
  return items.find((item) => item.kind === kind);
}

export function ConditionsStrip({
  overview,
  locale,
  dictionary,
}: Readonly<ConditionsStripProps>): ReactNode {
  const conditionsHref = `/${locale}/conditii`;

  if (!overview || overview.items.length === 0) {
    return (
      <div
        id="conditions"
        aria-label={dictionary.home.conditionsRegionLabel}
        className="scroll-mt-24"
      >
        <Link
          href={conditionsHref}
          className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
        >
          <GlassPanel padding="sm" interactive className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/15 text-[var(--status-warn)]"
              >
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-primary">
                  {dictionary.conditions.unavailableTitle}
                </p>
                <p className="mt-0.5 text-xs text-secondary">
                  {dictionary.conditions.unavailableDetail}
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex shrink-0 text-xs font-semibold text-[var(--accent-alpine)]">
              {dictionary.conditions.viewAllLink} →
            </span>
          </GlassPanel>
        </Link>
      </div>
    );
  }

  const prislop = findByKind(overview.items, 'road_prislop');
  const snow = findByKind(overview.items, 'snow');
  const weather = findByKind(overview.items, 'weather');

  const prislopStatus = prislop ? resolveVisualStatus(prislop) : 'caution';
  const snowStatus = snow ? resolveVisualStatus(snow) : 'caution';
  const weatherStatus = weather ? resolveVisualStatus(weather) : 'open';

  const prislopMetric = prislop
    ? formatCompactConditionMetric(prislop, locale, dictionary)
    : dictionary.conditions.unavailableTitle;
  const snowMetric = snow
    ? formatCompactConditionMetric(snow, locale, dictionary)
    : dictionary.conditions.unavailableTitle;
  const weatherMetric = weather
    ? formatCompactConditionMetric(weather, locale, dictionary)
    : dictionary.conditions.unavailableTitle;

  return (
    <div
      id="conditions"
      aria-label={dictionary.home.conditionsRegionLabel}
      className="scroll-mt-24"
    >
      {/* Single semantic responsive DOM tree: 2-col + full-width weather on mobile/tablet, 3-col on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-3.5 lg:gap-4">
        <Link
          href={conditionsHref}
          className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
        >
          <GlassPanel
            padding="sm"
            interactive
            className="relative flex h-full flex-col justify-between gap-2 md:flex-row md:items-center md:gap-3.5"
          >
            <div className="shrink-0">
              <ConditionStatusDot status={prislopStatus} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] md:text-xs font-semibold uppercase tracking-wide text-primary">
                  {dictionary.conditions.kinds.road_prislop.title}{' '}
                  <span className="hidden md:inline text-white/35" aria-hidden="true">
                    •
                  </span>{' '}
                  <span
                    className={cn('block md:inline font-bold', STATUS_TEXT_CLASS[prislopStatus])}
                  >
                    {getLocalizedStatusLabel('road_prislop', prislopStatus, dictionary)}
                  </span>
                </p>
                {prislop?.isStale ? (
                  <span className="absolute top-3 right-3 md:static shrink-0">
                    <StaleConditionBadge label={dictionary.conditions.staleBadge} />
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-[11px] md:text-xs text-secondary tabular-nums">
                {prislopMetric}
              </p>
              {prislop ? (
                <p className="mt-0.5 hidden md:block text-[11px] text-muted tabular-nums">
                  {dictionary.conditions.updatedAtLabel}:{' '}
                  {formatBucharestTimestamp(prislop.fetchedAt, locale)}
                </p>
              ) : null}
            </div>
          </GlassPanel>
        </Link>

        <Link
          href={conditionsHref}
          className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
        >
          <GlassPanel
            padding="sm"
            interactive
            className="relative flex h-full flex-col justify-between gap-2 md:flex-row md:items-center md:gap-3.5"
          >
            <div className="shrink-0">
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 md:h-9 md:w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10 text-[var(--accent-alpine)]"
              >
                <Snowflake className="h-4 w-4 md:h-5 md:w-5" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] md:text-xs font-semibold uppercase tracking-wide text-primary">
                  {dictionary.conditions.kinds.snow.title}{' '}
                  <span className="hidden md:inline text-white/35" aria-hidden="true">
                    •
                  </span>{' '}
                  <span className={cn('block md:inline font-bold', STATUS_TEXT_CLASS[snowStatus])}>
                    {getLocalizedStatusLabel('snow', snowStatus, dictionary)}
                  </span>
                </p>
                {snow?.isStale ? (
                  <span className="absolute top-3 right-3 md:static shrink-0">
                    <StaleConditionBadge label={dictionary.conditions.staleBadge} />
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-[11px] md:text-xs text-secondary tabular-nums">
                {snowMetric}
              </p>
              {snow ? (
                <p className="mt-0.5 hidden md:block text-[11px] text-muted tabular-nums">
                  {dictionary.conditions.updatedAtLabel}:{' '}
                  {formatBucharestTimestamp(snow.fetchedAt, locale)}
                </p>
              ) : null}
            </div>
          </GlassPanel>
        </Link>

        <Link
          href={conditionsHref}
          className="col-span-2 lg:col-span-1 block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-alpine)]"
        >
          <GlassPanel
            padding="sm"
            interactive
            className="flex h-full items-center gap-3 md:gap-3.5"
          >
            <div className="relative h-9 w-12 md:h-10 md:w-14 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-slate-900">
              <Image
                src={WEATHER_THUMB_SRC}
                alt={dictionary.conditions.kinds.weather.title}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] md:text-xs font-semibold uppercase tracking-wide text-primary">
                  {dictionary.conditions.kinds.weather.title}{' '}
                  <span className="text-white/35" aria-hidden="true">
                    •
                  </span>{' '}
                  <span className={cn('font-bold', STATUS_TEXT_CLASS[weatherStatus])}>
                    {getLocalizedStatusLabel('weather', weatherStatus, dictionary)}
                  </span>
                </p>
                {weather?.isStale ? (
                  <StaleConditionBadge label={dictionary.conditions.staleBadge} />
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-[11px] md:text-xs text-secondary tabular-nums">
                {weatherMetric}
              </p>
              {weather ? (
                <p className="mt-0.5 hidden sm:block text-[11px] text-muted tabular-nums">
                  {dictionary.conditions.updatedAtLabel}:{' '}
                  {formatBucharestTimestamp(weather.fetchedAt, locale)}
                </p>
              ) : null}
            </div>
          </GlassPanel>
        </Link>
      </div>
    </div>
  );
}
