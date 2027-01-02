import type { ContentLocale } from '@borsa/shared';

const BUCHAREST_TIMEZONE = 'Europe/Bucharest';

const DATE_TIME_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUCHAREST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function extractBucharestParts(date: Date): {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
} {
  const parts = DATE_TIME_PARTS_FORMATTER.formatToParts(date);
  const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
    const found = parts.find((part) => part.type === type)?.value ?? '0';
    return Number.parseInt(found, 10);
  };
  return {
    year: lookup('year'),
    month: lookup('month'),
    day: lookup('day'),
    hour: lookup('hour') === 24 ? 0 : lookup('hour'),
    minute: lookup('minute'),
  };
}

/**
 * Formats an ISO-8601 UTC timestamp as a `YYYY-MM-DDTHH:MM` string
 * in the `Europe/Bucharest` timezone for `<input type="datetime-local">`.
 */
export function isoToBucharestInput(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return '';
  }
  const parts = extractBucharestParts(new Date(parsed));
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

/**
 * Converts a `YYYY-MM-DDTHH:MM` wall-clock value interpreted in `Europe/Bucharest`
 * into an ISO-8601 UTC timestamp string (DST-safe via two-pass offset convergence).
 */
export function bucharestInputToIso(localValue: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(localValue.trim());
  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[1] ?? '0', 10);
  const month = Number.parseInt(match[2] ?? '0', 10);
  const day = Number.parseInt(match[3] ?? '0', 10);
  const hour = Number.parseInt(match[4] ?? '0', 10);
  const minute = Number.parseInt(match[5] ?? '0', 10);

  const desiredWallUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let candidateMs = desiredWallUtcMs;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const actualParts = extractBucharestParts(new Date(candidateMs));
    const actualWallUtcMs = Date.UTC(
      actualParts.year,
      actualParts.month - 1,
      actualParts.day,
      actualParts.hour,
      actualParts.minute,
      0,
      0,
    );
    const diffMs = desiredWallUtcMs - actualWallUtcMs;
    if (diffMs === 0) {
      break;
    }
    candidateMs += diffMs;
  }

  return new Date(candidateMs).toISOString();
}

const LOCALE_TAGS: Record<ContentLocale, string> = {
  ro: 'ro-RO',
  en: 'en-GB',
  it: 'it-IT',
};

export function formatBucharestDateTime(iso: string, locale: ContentLocale): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return iso;
  }
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    timeZone: BUCHAREST_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(parsed));
}

export function slugifyText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}
