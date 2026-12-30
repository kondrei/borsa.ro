import type { DayOpeningHours, OpeningHours, OpeningHoursTimeRange } from '@borsa/shared';

export const OPENING_HOURS_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type OpeningHoursDayKey = (typeof OPENING_HOURS_DAYS)[number];

export type OpeningHoursStatus = 'open' | 'closed' | 'unspecified';

export interface OpeningHoursEvaluation {
  readonly status: OpeningHoursStatus;
  readonly todayKey: OpeningHoursDayKey;
  readonly is24h: boolean;
  readonly closesAt?: string | undefined;
  readonly nextOpening?:
    | {
        readonly dayKey: OpeningHoursDayKey;
        readonly time: string;
        readonly isToday: boolean;
      }
    | undefined;
}

const WEEKDAY_MAP: Record<string, OpeningHoursDayKey> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};

function parseMinutes(hhmm: string): number {
  const [hoursStr, minutesStr] = hhmm.split(':');
  const hours = Number.parseInt(hoursStr ?? '0', 10);
  const minutes = Number.parseInt(minutesStr ?? '0', 10);
  return hours * 60 + minutes;
}

function getBucharestClockParts(referenceDate: Date): {
  dayKey: OpeningHoursDayKey;
  currentMinutes: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Bucharest',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(referenceDate);
  const weekday = parts.find((part) => part.type === 'weekday')?.value ?? 'Mon';
  const hourStr = parts.find((part) => part.type === 'hour')?.value ?? '0';
  const minuteStr = parts.find((part) => part.type === 'minute')?.value ?? '0';

  const dayKey = WEEKDAY_MAP[weekday] ?? 'mon';
  const hour = Number.parseInt(hourStr, 10) % 24;
  const minute = Number.parseInt(minuteStr, 10);

  return {
    dayKey,
    currentMinutes: hour * 60 + minute,
  };
}

function sortRanges(ranges: readonly OpeningHoursTimeRange[]): readonly OpeningHoursTimeRange[] {
  return [...ranges].sort((a, b) => parseMinutes(a.open) - parseMinutes(b.open));
}

function isDayConfigured(day: DayOpeningHours | undefined): day is DayOpeningHours {
  if (!day) {
    return false;
  }
  return day.closed || day.open24h || day.ranges.length > 0;
}

export function hasConfiguredOpeningHours(
  openingHours: OpeningHours | null | undefined,
): openingHours is OpeningHours {
  if (!openingHours) {
    return false;
  }
  return OPENING_HOURS_DAYS.some((key) => isDayConfigured(openingHours[key]));
}

function findNextOpening(
  openingHours: OpeningHours,
  todayKey: OpeningHoursDayKey,
  currentMinutes: number,
): OpeningHoursEvaluation['nextOpening'] {
  const todayIndex = OPENING_HOURS_DAYS.indexOf(todayKey);

  for (let offset = 0; offset < OPENING_HOURS_DAYS.length; offset += 1) {
    const candidateIndex = (todayIndex + offset) % OPENING_HOURS_DAYS.length;
    const dayKey = OPENING_HOURS_DAYS[candidateIndex];
    if (!dayKey) {
      continue;
    }
    const day = openingHours[dayKey];
    if (!day || day.closed) {
      continue;
    }
    if (day.open24h) {
      return { dayKey, time: '00:00', isToday: offset === 0 };
    }
    const sorted = sortRanges(day.ranges);
    for (const range of sorted) {
      const openMinutes = parseMinutes(range.open);
      if (offset === 0 && openMinutes <= currentMinutes) {
        continue;
      }
      return { dayKey, time: range.open, isToday: offset === 0 };
    }
  }

  return undefined;
}

/**
 * Evaluates a structured `OpeningHours` schedule in `Europe/Bucharest` timezone.
 * Supports 24h days, closed days, split ranges, and defensive overnight spans.
 */
export function evaluateOpeningHours(
  openingHours: OpeningHours | null | undefined,
  referenceDate: Date = new Date(),
): OpeningHoursEvaluation {
  const { dayKey: todayKey, currentMinutes } = getBucharestClockParts(referenceDate);

  if (!hasConfiguredOpeningHours(openingHours)) {
    return {
      status: 'unspecified',
      todayKey,
      is24h: false,
    };
  }

  const todayIndex = OPENING_HOURS_DAYS.indexOf(todayKey);
  const yesterdayKey =
    OPENING_HOURS_DAYS[(todayIndex + OPENING_HOURS_DAYS.length - 1) % OPENING_HOURS_DAYS.length];
  const yesterday = yesterdayKey ? openingHours[yesterdayKey] : undefined;

  if (yesterday && !yesterday.closed && !yesterday.open24h) {
    for (const range of sortRanges(yesterday.ranges)) {
      const openMinutes = parseMinutes(range.open);
      const closeMinutes = parseMinutes(range.close);
      if (openMinutes > closeMinutes && currentMinutes < closeMinutes) {
        return {
          status: 'open',
          todayKey,
          is24h: false,
          closesAt: range.close,
        };
      }
    }
  }

  const today = openingHours[todayKey];
  if (!isDayConfigured(today)) {
    return {
      status: 'unspecified',
      todayKey,
      is24h: false,
    };
  }

  if (today.open24h) {
    return {
      status: 'open',
      todayKey,
      is24h: true,
    };
  }

  if (today.closed) {
    return {
      status: 'closed',
      todayKey,
      is24h: false,
      nextOpening: findNextOpening(openingHours, todayKey, currentMinutes),
    };
  }

  for (const range of sortRanges(today.ranges)) {
    const openMinutes = parseMinutes(range.open);
    const closeMinutes = parseMinutes(range.close);

    if (openMinutes < closeMinutes) {
      if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
        return {
          status: 'open',
          todayKey,
          is24h: false,
          closesAt: range.close,
        };
      }
    } else if (openMinutes > closeMinutes && currentMinutes >= openMinutes) {
      return {
        status: 'open',
        todayKey,
        is24h: false,
        closesAt: range.close,
      };
    }
  }

  return {
    status: 'closed',
    todayKey,
    is24h: false,
    nextOpening: findNextOpening(openingHours, todayKey, currentMinutes),
  };
}
