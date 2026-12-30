import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EventResponse } from '@borsa/shared';
import { FallbackLocaleBanner } from '@/components/features/content';
import { EventCard } from '@/components/features/events';
import { formatEventTimeRange, groupEventsByBucharestDay } from '@/lib/events/format-event';
import { buildEventIcsContent } from '@/lib/events/ics';
import { parseEventsFilterState, toThisWeekendQuery } from '@/lib/events/query-params';
import { getDictionary } from '@/lib/i18n';

const SAMPLE_EVENT: EventResponse = {
  id: 5,
  slug: 'serbare-iarna-borsa',
  category: 'festival',
  status: 'published',
  organizerId: 1,
  placeId: null,
  coverMediaId: null,
  startsAt: '2026-12-26T16:00:00.000Z', // 18:00 Europe/Bucharest
  endsAt: '2026-12-26T20:00:00.000Z', // 22:00 Europe/Bucharest
  isAllDay: false,
  isFeatured: true,
  venueName: 'Complex Turistic Borșa',
  venueAddress: 'Str. Brădet 12, Borșa',
  latitude: 47.6489,
  longitude: 24.7251,
  ticketUrl: 'https://borsa.ro/bilete',
  publishedAt: '2026-12-01T10:00:00.000Z',
  cancelledAt: null,
  archivedAt: null,
  requestedLocale: 'en',
  resolvedLocale: 'ro',
  translation: {
    locale: 'ro',
    title: 'Serbare de Iarnă la Borșa',
    summary: 'Colinde, foc de tabără și concurs de schi nocturn.',
    description: 'Program complet de iarnă în Borșa.',
    venueNote: null,
  },
  availableLocales: ['ro'],
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

describe('Events calendar, This Weekend & .ics export', () => {
  it('defaults to weekend tab and serializes ThisWeekendEventsQuery', () => {
    const state = parseEventsFilterState({ category: 'festival' });
    expect(state.tab).toBe('weekend');
    expect(toThisWeekendQuery('ro', state, 12)).toEqual({
      page: 1,
      limit: 12,
      locale: 'ro',
      category: 'festival',
    });
  });

  it('formats Europe/Bucharest time ranges and groups events by day across ro/en/it', () => {
    const timeRangeRo = formatEventTimeRange(
      SAMPLE_EVENT.startsAt,
      SAMPLE_EVENT.endsAt,
      false,
      'ro',
      'Toată ziua',
    );
    expect(timeRangeRo).toBe('18:00 – 22:00');

    const groupsEn = groupEventsByBucharestDay([SAMPLE_EVENT], 'en');
    expect(groupsEn).toHaveLength(1);
    expect(groupsEn[0]?.dayKey).toBe('2026-12-26');
    expect(groupsEn[0]?.heading).toContain('December');

    const groupsIt = groupEventsByBucharestDay([SAMPLE_EVENT], 'it');
    expect(groupsIt[0]?.heading.toLowerCase()).toContain('dicembre');
  });

  it('renders EventCard and ro-fallback banner when resolvedLocale !== requestedLocale', () => {
    const dict = getDictionary('en');

    render(
      <div>
        <FallbackLocaleBanner dictionary={dict} />
        <EventCard
          event={SAMPLE_EVENT}
          locale="en"
          labels={{
            categoryLabel: dict.events.categories[SAMPLE_EVENT.category],
            featuredBadge: dict.events.featuredBadge,
            allDayLabel: dict.events.allDayLabel,
            cancelledLabel: dict.events.statuses.cancelled,
          }}
        />
      </div>,
    );

    expect(screen.getByTestId('fallback-locale-banner')).toBeInTheDocument();
    expect(screen.getByText('Serbare de Iarnă la Borșa')).toBeInTheDocument();
    expect(screen.getByText('18:00 – 22:00')).toBeInTheDocument();
  });

  it('builds valid RFC 5545 .ics calendar payload with escaped text', () => {
    const ics = buildEventIcsContent(
      {
        id: SAMPLE_EVENT.id,
        slug: SAMPLE_EVENT.slug,
        title: 'Serbare, Borșa; Iarnă',
        description: 'Line 1\nLine 2',
        startsAt: SAMPLE_EVENT.startsAt,
        endsAt: SAMPLE_EVENT.endsAt,
        isAllDay: false,
        location: 'Complex Borșa, Maramureș',
        url: 'https://borsa.ro/ro/evenimente/serbare-iarna-borsa',
      },
      new Date('2026-12-20T12:00:00.000Z'),
    );

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('UID:event-5-serbare-iarna-borsa@borsa.ro');
    expect(ics).toContain('DTSTART:20261226T160000Z');
    expect(ics).toContain('DTEND:20261226T200000Z');
    expect(ics).toContain('SUMMARY:Serbare\\, Borșa\\; Iarnă');
    expect(ics).toContain('DESCRIPTION:Line 1\\nLine 2');
    expect(ics).toContain('END:VCALENDAR');
  });
});
