import type { EventResponse } from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n';

const INTL_LOCALE_MAP: Record<ContentLocale, string> = {
  ro: 'ro-RO',
  en: 'en-GB',
  it: 'it-IT',
};

export function getBucharestDayKey(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 10);
  }
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(parsed);
}

export function formatEventDayHeading(isoDate: string, locale: ContentLocale): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatEventBadgeDate(
  isoDate: string,
  locale: ContentLocale,
): { readonly day: string; readonly month: string } {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { day: '--', month: '---' };
  }
  const day = new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
  }).format(parsed);
  const month = new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    month: 'short',
  })
    .format(parsed)
    .toUpperCase();

  return { day, month };
}

export function formatEventTimeRange(
  startsAt: string,
  endsAt: string,
  isAllDay: boolean,
  locale: ContentLocale,
  allDayLabel: string,
): string {
  if (isAllDay) {
    return allDayLabel;
  }

  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return '';
  }

  const timeFormatter = new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const startDay = getBucharestDayKey(startsAt);
  const endDay = getBucharestDayKey(endsAt);
  const startTime = timeFormatter.format(start);
  const endTime = timeFormatter.format(end);

  if (startDay === endDay) {
    return startTime === endTime ? startTime : `${startTime} – ${endTime}`;
  }

  const shortDateFormatter = new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    timeZone: 'Europe/Bucharest',
    day: 'numeric',
    month: 'short',
  });
  return `${shortDateFormatter.format(start)} ${startTime} – ${shortDateFormatter.format(end)} ${endTime}`;
}

export interface EventDayGroup {
  readonly dayKey: string;
  readonly heading: string;
  readonly events: readonly EventResponse[];
}

export function groupEventsByBucharestDay(
  events: readonly EventResponse[],
  locale: ContentLocale,
): readonly EventDayGroup[] {
  const groups = new Map<string, { heading: string; events: EventResponse[] }>();

  for (const event of events) {
    const dayKey = getBucharestDayKey(event.startsAt);
    const existing = groups.get(dayKey);
    if (existing) {
      existing.events.push(event);
    } else {
      groups.set(dayKey, {
        heading: formatEventDayHeading(event.startsAt, locale),
        events: [event],
      });
    }
  }

  return Array.from(groups.entries()).map(([dayKey, group]) => ({
    dayKey,
    heading: group.heading,
    events: group.events,
  }));
}
