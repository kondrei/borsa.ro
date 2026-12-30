import type { DayOpeningHours, OpeningHours } from '@borsa/shared';
import { Clock } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { GlassPanel } from '@/components/ui/glass-panel';
import {
  OPENING_HOURS_DAYS,
  evaluateOpeningHours,
  type OpeningHoursDayKey,
} from '@/lib/directory/opening-hours';
import { cn } from '@/lib/utils/cn';

export interface OpeningHoursLabels {
  readonly heading: string;
  readonly timezoneNote: string;
  readonly openNow: string;
  readonly closedNow: string;
  readonly unspecified: string;
  readonly open24h: string;
  readonly closedDay: string;
  readonly closesAtPrefix: string;
  readonly opensAtPrefix: string;
  readonly todayBadge: string;
  readonly days: Record<OpeningHoursDayKey, string>;
}

export interface OpeningHoursCardProps {
  openingHours: OpeningHours | null;
  labels: OpeningHoursLabels;
  referenceDate?: Date | undefined;
}

function formatDaySchedule(day: DayOpeningHours | undefined, labels: OpeningHoursLabels): string {
  if (!day) {
    return '—';
  }
  if (day.closed) {
    return labels.closedDay;
  }
  if (day.open24h) {
    return labels.open24h;
  }
  if (day.ranges.length === 0) {
    return '—';
  }
  return day.ranges.map((range) => `${range.open} – ${range.close}`).join(', ');
}

export function OpeningHoursCard({
  openingHours,
  labels,
  referenceDate,
}: Readonly<OpeningHoursCardProps>): ReactNode {
  const evaluation = evaluateOpeningHours(openingHours, referenceDate);

  const badgeProps =
    evaluation.status === 'open'
      ? {
          variant: 'open' as const,
          dot: true,
          text: evaluation.closesAt
            ? `${labels.openNow} · ${labels.closesAtPrefix} ${evaluation.closesAt}`
            : labels.openNow,
        }
      : evaluation.status === 'closed'
        ? {
            variant: 'closed' as const,
            dot: true,
            text: evaluation.nextOpening
              ? `${labels.closedNow} · ${labels.opensAtPrefix} ${evaluation.nextOpening.time} (${labels.days[evaluation.nextOpening.dayKey]})`
              : labels.closedNow,
          }
        : {
            variant: 'neutral' as const,
            dot: false,
            text: labels.unspecified,
          };

  return (
    <GlassPanel padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[var(--accent-alpine)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-primary">{labels.heading}</h2>
        </div>

        <Badge variant={badgeProps.variant} dot={badgeProps.dot} className="tabular-nums">
          {badgeProps.text}
        </Badge>
      </div>

      {evaluation.status !== 'unspecified' && openingHours ? (
        <dl className="divide-y divide-white/8 text-sm">
          {OPENING_HOURS_DAYS.map((dayKey) => {
            const isToday = evaluation.todayKey === dayKey;
            const scheduleText = formatDaySchedule(openingHours[dayKey], labels);

            return (
              <div
                key={dayKey}
                data-today={isToday ? 'true' : undefined}
                className={cn(
                  'flex items-center justify-between gap-4 py-2 px-2.5 rounded-lg',
                  isToday ? 'bg-sky-400/10 border border-sky-400/25' : '',
                )}
              >
                <dt className="flex items-center gap-2 font-medium text-secondary">
                  <span className={isToday ? 'text-primary font-semibold' : undefined}>
                    {labels.days[dayKey]}
                  </span>
                  {isToday ? (
                    <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-200">
                      {labels.todayBadge}
                    </span>
                  ) : null}
                </dt>
                <dd
                  className={cn(
                    'text-right tabular-nums',
                    isToday ? 'font-semibold text-primary' : 'text-secondary',
                  )}
                >
                  {scheduleText}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="text-sm text-muted">{labels.unspecified}</p>
      )}

      {openingHours?.note ? (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-secondary">
          {openingHours.note}
        </p>
      ) : null}

      <p className="text-[11px] text-muted">{labels.timezoneNote}</p>
    </GlassPanel>
  );
}
