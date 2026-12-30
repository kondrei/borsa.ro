import type { OpeningHours } from '@borsa/shared';
import { describe, expect, it } from 'vitest';
import { evaluateOpeningHours } from '@/lib/directory/opening-hours';

describe('evaluateOpeningHours (Europe/Bucharest)', () => {
  it('returns unspecified when openingHours is null or empty', () => {
    expect(evaluateOpeningHours(null, new Date('2026-12-30T10:00:00Z')).status).toBe('unspecified');
    expect(evaluateOpeningHours({}, new Date('2026-12-30T10:00:00Z')).status).toBe('unspecified');
  });

  it('computes open/closed status for split ranges in Europe/Bucharest (UTC+2 in winter)', () => {
    // 2026-12-30 is Wednesday.
    const schedule: OpeningHours = {
      wed: {
        closed: false,
        open24h: false,
        ranges: [
          { open: '09:00', close: '12:00' },
          { open: '14:00', close: '20:00' },
        ],
      },
      thu: {
        closed: false,
        open24h: false,
        ranges: [{ open: '09:00', close: '18:00' }],
      },
    };

    // 08:30 UTC = 10:30 EET -> open (first range)
    const morning = evaluateOpeningHours(schedule, new Date('2026-12-30T08:30:00Z'));
    expect(morning.status).toBe('open');
    expect(morning.todayKey).toBe('wed');
    expect(morning.closesAt).toBe('12:00');

    // 11:00 UTC = 13:00 EET -> closed between split ranges, next opening at 14:00 today
    const middayBreak = evaluateOpeningHours(schedule, new Date('2026-12-30T11:00:00Z'));
    expect(middayBreak.status).toBe('closed');
    expect(middayBreak.nextOpening).toEqual({
      dayKey: 'wed',
      time: '14:00',
      isToday: true,
    });
  });

  it('handles 24h days and closed days correctly', () => {
    const schedule: OpeningHours = {
      wed: { closed: true, open24h: false, ranges: [] },
      thu: { closed: false, open24h: true, ranges: [] },
    };

    const wed = evaluateOpeningHours(schedule, new Date('2026-12-30T10:00:00Z'));
    expect(wed.status).toBe('closed');
    expect(wed.nextOpening).toEqual({
      dayKey: 'thu',
      time: '00:00',
      isToday: false,
    });

    const thu = evaluateOpeningHours(schedule, new Date('2026-12-31T01:00:00Z'));
    expect(thu.status).toBe('open');
    expect(thu.is24h).toBe(true);
  });

  it('handles defensive overnight ranges spanning past midnight', () => {
    const schedule: OpeningHours = {
      wed: {
        closed: false,
        open24h: false,
        ranges: [{ open: '20:00', close: '02:00' }],
      },
      thu: { closed: true, open24h: false, ranges: [] },
    };

    // 2026-12-30 23:30 UTC = 2026-12-31 01:30 EET (Thursday early morning, still within Wed 20:00-02:00)
    const afterMidnight = evaluateOpeningHours(schedule, new Date('2026-12-30T23:30:00Z'));
    expect(afterMidnight.status).toBe('open');
    expect(afterMidnight.todayKey).toBe('thu');
    expect(afterMidnight.closesAt).toBe('02:00');
  });
});
