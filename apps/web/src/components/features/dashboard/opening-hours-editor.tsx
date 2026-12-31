'use client';

import {
  OpeningHoursSchema,
  type DayOpeningHours,
  type OpeningHours,
  type OpeningHoursTimeRange,
} from '@borsa/shared';
import { Clock, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import {
  OPENING_HOURS_DAYS,
  evaluateOpeningHours,
  type OpeningHoursDayKey,
} from '@/lib/directory/opening-hours';
import type { OpeningHoursEditorLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface OpeningHoursEditorProps {
  readonly labels: OpeningHoursEditorLabels;
  readonly value: OpeningHours;
  readonly onChange: (next: OpeningHours) => void;
  readonly disabled?: boolean | undefined;
}

type DayMode = 'closed' | 'open24h' | 'custom';

function getDayMode(day: DayOpeningHours | undefined): DayMode {
  if (!day || day.closed) {
    return 'closed';
  }
  if (day.open24h) {
    return 'open24h';
  }
  return 'custom';
}

export function OpeningHoursEditor({
  labels,
  value,
  onChange,
  disabled = false,
}: Readonly<OpeningHoursEditorProps>): ReactNode {
  const evaluation = evaluateOpeningHours(value);
  const validationResult = OpeningHoursSchema.safeParse(value);

  const updateDay = (dayKey: OpeningHoursDayKey, nextDay: DayOpeningHours): void => {
    onChange({
      ...value,
      [dayKey]: nextDay,
    });
  };

  const handleModeChange = (dayKey: OpeningHoursDayKey, mode: DayMode): void => {
    if (mode === 'closed') {
      updateDay(dayKey, { closed: true, open24h: false, ranges: [] });
      return;
    }
    if (mode === 'open24h') {
      updateDay(dayKey, { closed: false, open24h: true, ranges: [] });
      return;
    }
    const existing = value[dayKey];
    const ranges =
      existing && existing.ranges.length > 0
        ? existing.ranges
        : [{ open: '09:00', close: '18:00' }];
    updateDay(dayKey, { closed: false, open24h: false, ranges });
  };

  const handleRangeChange = (
    dayKey: OpeningHoursDayKey,
    index: number,
    field: keyof OpeningHoursTimeRange,
    timeValue: string,
  ): void => {
    const existing = value[dayKey];
    const currentRanges = existing?.ranges ?? [];
    const nextRanges = currentRanges.map((range, idx) =>
      idx === index ? { ...range, [field]: timeValue } : range,
    );
    updateDay(dayKey, { closed: false, open24h: false, ranges: nextRanges });
  };

  const handleAddRange = (dayKey: OpeningHoursDayKey): void => {
    const existing = value[dayKey];
    const currentRanges = existing?.ranges ?? [];
    if (currentRanges.length >= 4) {
      return;
    }
    updateDay(dayKey, {
      closed: false,
      open24h: false,
      ranges: [...currentRanges, { open: '14:00', close: '20:00' }],
    });
  };

  const handleRemoveRange = (dayKey: OpeningHoursDayKey, index: number): void => {
    const existing = value[dayKey];
    const currentRanges = existing?.ranges ?? [];
    const nextRanges = currentRanges.filter((_, idx) => idx !== index);
    if (nextRanges.length === 0) {
      updateDay(dayKey, { closed: true, open24h: false, ranges: [] });
      return;
    }
    updateDay(dayKey, { closed: false, open24h: false, ranges: nextRanges });
  };

  const previewBadgeVariant =
    evaluation.status === 'open' ? 'open' : evaluation.status === 'closed' ? 'closed' : 'neutral';

  const previewLabel =
    evaluation.status === 'open'
      ? labels.previewOpenNow
      : evaluation.status === 'closed'
        ? labels.previewClosedNow
        : labels.previewUnspecified;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-primary">
            {labels.sectionTitle}
          </h3>
          <p className="text-xs text-secondary">{labels.sectionSubtitle}</p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-muted">
          <Clock className="h-3.5 w-3.5 text-[var(--accent-alpine)]" aria-hidden="true" />
          <span>{labels.previewLabel}:</span>
          <Badge variant={previewBadgeVariant} dot>
            {previewLabel}
          </Badge>
        </div>
      </div>

      {!validationResult.success ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-closed)]/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-100"
        >
          {labels.invalidRangeError}
        </div>
      ) : null}

      <div className="space-y-2.5">
        {OPENING_HOURS_DAYS.map((dayKey) => {
          const day = value[dayKey];
          const mode = getDayMode(day);
          const ranges = day?.ranges ?? [];

          return (
            <div
              key={dayKey}
              className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/55 p-3.5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="w-28 shrink-0 text-sm font-semibold text-primary">
                  {labels.days[dayKey]}
                </span>

                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label={labels.days[dayKey]}
                >
                  {(
                    [
                      { id: 'custom', label: labels.statusCustom },
                      { id: 'open24h', label: labels.status24h },
                      { id: 'closed', label: labels.statusClosed },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      disabled={disabled}
                      aria-pressed={mode === option.id}
                      onClick={() => {
                        handleModeChange(dayKey, option.id);
                      }}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                        mode === option.id
                          ? 'bg-[var(--accent-alpine)] text-[var(--bg-canvas)] font-semibold'
                          : 'border border-[var(--glass-border)] bg-[var(--bg-surface)] text-secondary hover:bg-[var(--bg-surface-hover)] hover:text-primary',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {mode === 'custom' ? (
                <div className="mt-3 space-y-2 border-t border-white/8 pt-3">
                  {ranges.map((range, index) => {
                    const isInvalid = range.open >= range.close;
                    return (
                      <div key={`${dayKey}-${index}`} className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor={`${dayKey}-open-${index}`}>
                          {labels.days[dayKey]} {labels.openLabel}
                        </label>
                        <input
                          id={`${dayKey}-open-${index}`}
                          type="time"
                          value={range.open}
                          disabled={disabled}
                          onChange={(event) => {
                            handleRangeChange(dayKey, index, 'open', event.target.value);
                          }}
                          className={cn(
                            'rounded-lg border bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-primary tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                            isInvalid
                              ? 'border-[var(--status-closed)]'
                              : 'border-[var(--glass-border)]',
                          )}
                        />
                        <span className="text-xs text-muted">–</span>
                        <label className="sr-only" htmlFor={`${dayKey}-close-${index}`}>
                          {labels.days[dayKey]} {labels.closeLabel}
                        </label>
                        <input
                          id={`${dayKey}-close-${index}`}
                          type="time"
                          value={range.close}
                          disabled={disabled}
                          onChange={(event) => {
                            handleRangeChange(dayKey, index, 'close', event.target.value);
                          }}
                          className={cn(
                            'rounded-lg border bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-primary tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
                            isInvalid
                              ? 'border-[var(--status-closed)]'
                              : 'border-[var(--glass-border)]',
                          )}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={disabled}
                          aria-label={`${labels.removeRangeCta} ${labels.days[dayKey]}`}
                          onClick={() => {
                            handleRemoveRange(dayKey, index);
                          }}
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-muted hover:text-red-300"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    );
                  })}

                  {ranges.length < 4 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled}
                      onClick={() => {
                        handleAddRange(dayKey);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {labels.addRangeCta}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div>
        <label
          htmlFor="opening-hours-note"
          className="mb-1.5 block text-xs font-medium text-secondary"
        >
          {labels.noteLabel}
        </label>
        <Input
          id="opening-hours-note"
          type="text"
          value={value.note ?? ''}
          disabled={disabled}
          maxLength={300}
          placeholder={labels.notePlaceholder}
          onChange={(event) => {
            const nextNote = event.target.value;
            onChange({
              ...value,
              note: nextNote.trim().length > 0 ? nextNote : null,
            });
          }}
        />
      </div>
    </div>
  );
}
