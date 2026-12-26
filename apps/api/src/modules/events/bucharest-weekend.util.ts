export const BUCHAREST_TIMEZONE = 'Europe/Bucharest';

export interface WeekendWindow {
  readonly start: Date;
  readonly end: Date;
  readonly timezone: typeof BUCHAREST_TIMEZONE;
}

interface ZonedWallClock {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly weekday: number; // 1 = Monday .. 7 = Sunday
}

const WEEKDAY_MAP: Readonly<Record<string, number>> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

const BUCHAREST_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: BUCHAREST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function getBucharestWallClock(date: Date): ZonedWallClock {
  const parts = BUCHAREST_FORMATTER.formatToParts(date);
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;
  let minute = 0;
  let second = 0;
  let weekday = 1;

  for (const part of parts) {
    switch (part.type) {
      case 'year':
        year = Number.parseInt(part.value, 10);
        break;
      case 'month':
        month = Number.parseInt(part.value, 10);
        break;
      case 'day':
        day = Number.parseInt(part.value, 10);
        break;
      case 'hour':
        hour = Number.parseInt(part.value, 10) % 24;
        break;
      case 'minute':
        minute = Number.parseInt(part.value, 10);
        break;
      case 'second':
        second = Number.parseInt(part.value, 10);
        break;
      case 'weekday': {
        const mapped = WEEKDAY_MAP[part.value];
        if (mapped !== undefined) {
          weekday = mapped;
        }
        break;
      }
      default:
        break;
    }
  }

  return { year, month, day, hour, minute, second, weekday };
}

function getBucharestOffsetMs(instant: Date): number {
  const zoned = getBucharestWallClock(instant);
  const asUtcMs = Date.UTC(
    zoned.year,
    zoned.month - 1,
    zoned.day,
    zoned.hour,
    zoned.minute,
    zoned.second,
    0,
  );
  const instantSecMs = Math.floor(instant.getTime() / 1000) * 1000;
  return asUtcMs - instantSecMs;
}

export function bucharestWallClockToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  millisecond: number,
): Date {
  const guessMs = Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
  const offsetFirst = getBucharestOffsetMs(new Date(guessMs));
  const candidateMs = guessMs - offsetFirst;
  const offsetSecond = getBucharestOffsetMs(new Date(candidateMs));
  return new Date(guessMs - offsetSecond);
}

function addCalendarDays(
  year: number,
  month: number,
  day: number,
  deltaDays: number,
): { readonly year: number; readonly month: number; readonly day: number } {
  const shifted = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

/**
 * Computes the active or upcoming weekend window in Europe/Bucharest timezone:
 * Friday 17:00:00.000 through Sunday 23:59:59.999 local time.
 */
export function getBucharestThisWeekendWindow(referenceAt: Date = new Date()): WeekendWindow {
  const local = getBucharestWallClock(referenceAt);
  // Mon(1)->+4, Tue(2)->+3, Wed(3)->+2, Thu(4)->+1, Fri(5)->0, Sat(6)->-1, Sun(7)->-2
  const daysToFriday = 5 - local.weekday;
  const friday = addCalendarDays(local.year, local.month, local.day, daysToFriday);
  const sunday = addCalendarDays(friday.year, friday.month, friday.day, 2);

  return {
    start: bucharestWallClockToUtc(friday.year, friday.month, friday.day, 17, 0, 0, 0),
    end: bucharestWallClockToUtc(sunday.year, sunday.month, sunday.day, 23, 59, 59, 999),
    timezone: BUCHAREST_TIMEZONE,
  };
}
