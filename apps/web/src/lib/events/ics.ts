export interface EventIcsPayload {
  readonly id: number;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly isAllDay: boolean;
  readonly location?: string | undefined;
  readonly url: string;
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}

function formatIcsUtcTimestamp(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '19700101T000000Z';
  }
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const hours = String(parsed.getUTCHours()).padStart(2, '0');
  const minutes = String(parsed.getUTCMinutes()).padStart(2, '0');
  const seconds = String(parsed.getUTCSeconds()).padStart(2, '0');
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

function formatIcsBucharestDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '19700101';
  }
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed);
  return formatted.replaceAll('-', '');
}

function addDaysToCompactDate(compactDate: string, days: number): string {
  const year = Number.parseInt(compactDate.slice(0, 4), 10);
  const month = Number.parseInt(compactDate.slice(4, 6), 10) - 1;
  const day = Number.parseInt(compactDate.slice(6, 8), 10);
  const utc = new Date(Date.UTC(year, month, day + days));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function buildEventIcsContent(event: EventIcsPayload, now: Date = new Date()): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Borsa.ro//Events Calendar//RO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:event-${event.id}-${event.slug}@borsa.ro`,
    `DTSTAMP:${formatIcsUtcTimestamp(now.toISOString())}`,
  ];

  if (event.isAllDay) {
    const startDate = formatIcsBucharestDate(event.startsAt);
    const endDateInclusive = formatIcsBucharestDate(event.endsAt);
    const dtEndExclusive = addDaysToCompactDate(
      endDateInclusive >= startDate ? endDateInclusive : startDate,
      1,
    );
    lines.push(`DTSTART;VALUE=DATE:${startDate}`);
    lines.push(`DTEND;VALUE=DATE:${dtEndExclusive}`);
  } else {
    lines.push(`DTSTART:${formatIcsUtcTimestamp(event.startsAt)}`);
    lines.push(`DTEND:${formatIcsUtcTimestamp(event.endsAt)}`);
  }

  lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
  lines.push(`DESCRIPTION:${escapeIcsText(event.description.slice(0, 1200))}`);
  if (event.location) {
    lines.push(`LOCATION:${escapeIcsText(event.location)}`);
  }
  lines.push(`URL:${event.url}`);
  lines.push('END:VEVENT');
  lines.push('END:VCALENDAR');

  return `${lines.join('\r\n')}\r\n`;
}
