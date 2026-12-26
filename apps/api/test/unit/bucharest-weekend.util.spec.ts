import { describe, expect, it } from 'vitest';
import {
  BUCHAREST_TIMEZONE,
  bucharestWallClockToUtc,
  getBucharestThisWeekendWindow,
} from '../../src/modules/events/bucharest-weekend.util.js';

describe('bucharest-weekend.util', () => {
  it('computes Friday 17:00 to Sunday 23:59:59.999 in winter (EET, UTC+2) from a Wednesday', () => {
    // Wed 2026-01-14 10:00:00Z -> Fri 2026-01-16 17:00 EET (15:00Z) .. Sun 2026-01-18 23:59:59.999 EET (21:59:59.999Z)
    const window = getBucharestThisWeekendWindow(new Date('2026-01-14T10:00:00.000Z'));

    expect(window.timezone).toBe(BUCHAREST_TIMEZONE);
    expect(window.start.toISOString()).toBe('2026-01-16T15:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-01-18T21:59:59.999Z');
  });

  it('computes Friday 17:00 to Sunday 23:59:59.999 in summer (EEST, UTC+3) from a Saturday', () => {
    // Sat 2026-07-18 09:00:00Z -> Fri 2026-07-17 17:00 EEST (14:00Z) .. Sun 2026-07-19 23:59:59.999 EEST (20:59:59.999Z)
    const window = getBucharestThisWeekendWindow(new Date('2026-07-18T09:00:00.000Z'));

    expect(window.start.toISOString()).toBe('2026-07-17T14:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-07-19T20:59:59.999Z');
  });

  it('keeps the current weekend when referenceAt is Sunday late evening in Bucharest', () => {
    // Sun 2026-01-18 23:30 EET = 2026-01-18 21:30Z
    const window = getBucharestThisWeekendWindow(new Date('2026-01-18T21:30:00.000Z'));

    expect(window.start.toISOString()).toBe('2026-01-16T15:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-01-18T21:59:59.999Z');
  });

  it('handles spring DST transition weekend (EET UTC+2 on Friday -> EEST UTC+3 on Sunday)', () => {
    // Last Sunday of March 2026 is 2026-03-29 (clocks spring forward from UTC+2 to UTC+3)
    // Fri 2026-03-27 17:00 EET = 15:00Z; Sun 2026-03-29 23:59:59.999 EEST = 20:59:59.999Z
    const window = getBucharestThisWeekendWindow(new Date('2026-03-25T12:00:00.000Z'));

    expect(window.start.toISOString()).toBe('2026-03-27T15:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-03-29T20:59:59.999Z');
  });

  it('handles autumn DST transition weekend (EEST UTC+3 on Friday -> EET UTC+2 on Sunday)', () => {
    // Last Sunday of October 2026 is 2026-10-25 (clocks fall back from UTC+3 to UTC+2)
    // Fri 2026-10-23 17:00 EEST = 14:00Z; Sun 2026-10-25 23:59:59.999 EET = 21:59:59.999Z
    const window = getBucharestThisWeekendWindow(new Date('2026-10-21T12:00:00.000Z'));

    expect(window.start.toISOString()).toBe('2026-10-23T14:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-10-25T21:59:59.999Z');
  });

  it('converts Bucharest wall clock accurately across seasons', () => {
    expect(bucharestWallClockToUtc(2026, 1, 16, 17, 0, 0, 0).toISOString()).toBe(
      '2026-01-16T15:00:00.000Z',
    );
    expect(bucharestWallClockToUtc(2026, 7, 17, 17, 0, 0, 0).toISOString()).toBe(
      '2026-07-17T14:00:00.000Z',
    );
  });
});
