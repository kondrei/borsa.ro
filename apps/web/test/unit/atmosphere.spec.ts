import fs from 'node:fs';
import path from 'node:path';
import type { ConditionOverviewResponse, ConditionSnapshotResponse } from '@borsa/shared';
import { describe, expect, it } from 'vitest';
import {
  CHAPTER3_SCREEN_KEYS,
  getHeroManifest,
  parseDevAtmosphereOverride,
  parseHeroManifest,
  resolveAtmosphere,
  resolveBucharestSeason,
  resolveBucharestTimeOfDay,
  resolveWeatherFromConditions,
  selectHeroForScreen,
  type AtmosphericContext,
} from '@/lib/atmosphere';

function makeSnapshot(overrides: Partial<ConditionSnapshotResponse>): ConditionSnapshotResponse {
  return {
    id: 1,
    kind: 'weather',
    severity: 'normal',
    source: 'upstream',
    summaryRo: 'Cer senin în Borșa',
    summaryEn: 'Clear skies in Borșa',
    summaryIt: 'Cielo sereno a Borșa',
    payload: {
      temperatureC: 12,
      windKph: 8,
      precipitationMm: 0,
      visibilityMeters: 10000,
    },
    fetchedAt: '2026-07-15T10:00:00.000Z',
    expiresAt: '2026-07-15T10:30:00.000Z',
    isStale: false,
    isManualOverride: false,
    overrideReason: null,
    overriddenByUserId: null,
    lastError: null,
    updatedAt: '2026-07-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('Hero Manifest & Asset Integrity', () => {
  it('validates heroes-manifest.json and confirms all 12 assets exist in apps/web/public', () => {
    const manifest = getHeroManifest();
    expect(manifest.items).toHaveLength(12);

    const publicDir = path.resolve(process.cwd(), 'public');
    for (const item of manifest.items) {
      expect(item.src.startsWith('/images/heroes/')).toBe(true);
      const assetPath = path.join(publicDir, item.src.replace(/^\//, ''));
      expect(fs.existsSync(assetPath), `Missing hero asset: ${assetPath}`).toBe(true);
    }
  });

  it('rejects invalid manifest payloads fail-fast', () => {
    expect(() =>
      parseHeroManifest({
        description: 'Broken',
        targetDirectory: 'apps/web/public/images/heroes',
        items: [],
      }),
    ).toThrow();
  });
});

describe('Europe/Bucharest DST-safe Time & Season Bucketing', () => {
  it('resolves seasons accurately across the calendar', () => {
    expect(resolveBucharestSeason(new Date('2026-01-15T10:00:00Z'))).toBe('winter');
    expect(resolveBucharestSeason(new Date('2026-04-15T10:00:00Z'))).toBe('spring');
    expect(resolveBucharestSeason(new Date('2026-07-15T10:00:00Z'))).toBe('summer');
    expect(resolveBucharestSeason(new Date('2026-10-15T10:00:00Z'))).toBe('autumn');
  });

  it('handles winter (UTC+2) and summer DST (UTC+3) hours accurately', () => {
    // Winter (UTC+2): 05:30Z = 07:30 Bucharest (dawn), 10:00Z = 12:00 (day), 14:30Z = 16:30 (dusk), 18:00Z = 20:00 (night)
    expect(resolveBucharestTimeOfDay(new Date('2026-01-15T05:30:00Z'), 'winter')).toBe('dawn');
    expect(resolveBucharestTimeOfDay(new Date('2026-01-15T10:00:00Z'), 'winter')).toBe('day');
    expect(resolveBucharestTimeOfDay(new Date('2026-01-15T14:30:00Z'), 'winter')).toBe('dusk');
    expect(resolveBucharestTimeOfDay(new Date('2026-01-15T18:00:00Z'), 'winter')).toBe('night');

    // Summer DST (UTC+3): 02:30Z = 05:30 Bucharest (dawn), 10:00Z = 13:00 (day), 17:30Z = 20:30 (dusk), 20:30Z = 23:30 (night)
    expect(resolveBucharestTimeOfDay(new Date('2026-07-15T02:30:00Z'), 'summer')).toBe('dawn');
    expect(resolveBucharestTimeOfDay(new Date('2026-07-15T10:00:00Z'), 'summer')).toBe('day');
    expect(resolveBucharestTimeOfDay(new Date('2026-07-15T17:30:00Z'), 'summer')).toBe('dusk');
    expect(resolveBucharestTimeOfDay(new Date('2026-07-15T20:30:00Z'), 'summer')).toBe('night');
  });
});

describe('ConditionSnapshot -> Weather Normalization & Fallbacks', () => {
  it('maps storm, snow, fog_mist, rain, cloudy, and clear snapshots accurately', () => {
    expect(
      resolveWeatherFromConditions(
        [
          makeSnapshot({
            severity: 'critical',
            summaryRo: 'Furtună puternică și viscol',
            payload: { windKph: 75, precipitationMm: 12 },
          }),
        ],
        'autumn',
      ),
    ).toBe('storm');

    expect(
      resolveWeatherFromConditions(
        [
          makeSnapshot({
            summaryRo: 'Ninsoare moderată în Borșa',
            payload: { temperatureC: -3, precipitationMm: 4 },
          }),
        ],
        'winter',
      ),
    ).toBe('snow');

    expect(
      resolveWeatherFromConditions(
        [
          makeSnapshot({
            summaryRo: 'Ceață densă pe creste',
            payload: { visibilityMeters: 400 },
          }),
        ],
        'autumn',
      ),
    ).toBe('fog_mist');

    expect(
      resolveWeatherFromConditions(
        [
          makeSnapshot({
            summaryRo: 'Ploaie ușoară de vară',
            payload: { temperatureC: 14, precipitationMm: 6 },
          }),
        ],
        'summer',
      ),
    ).toBe('rain');

    expect(
      resolveWeatherFromConditions(
        [makeSnapshot({ summaryRo: 'Cer noros în Munții Rodnei', payload: { temperatureC: 9 } })],
        'spring',
      ),
    ).toBe('cloudy');

    expect(resolveWeatherFromConditions([makeSnapshot({})], 'summer')).toBe('clear');
  });

  it('falls back cleanly to clear when conditions fail and snow when winter snow cover exists without weather', () => {
    expect(resolveWeatherFromConditions(null, 'summer')).toBe('clear');

    const overview: ConditionOverviewResponse = {
      timezone: 'Europe/Bucharest',
      generatedAt: '2026-01-15T10:00:00.000Z',
      items: [
        makeSnapshot({
          kind: 'snow',
          isStale: true,
          summaryRo: 'Strat 50 cm',
          payload: { snowDepthCm: 50 },
        }),
      ],
    };
    expect(resolveWeatherFromConditions(overview, 'winter')).toBe('snow');
  });
});

describe('Dev-only ?atmosphere= Override Guard', () => {
  it('applies valid override in development/test and ignores it in production', () => {
    const devResult = parseDevAtmosphereOverride('rain-day-autumn', 'development');
    expect(devResult).toEqual({
      weather: 'rain',
      timeOfDay: 'day',
      season: 'autumn',
      isOverride: true,
    });

    const prodResult = parseDevAtmosphereOverride('rain-day-autumn', 'production');
    expect(prodResult).toBeNull();

    const resolvedInProd = resolveAtmosphere({
      now: new Date('2026-07-15T10:00:00Z'),
      conditions: null,
      overrideParam: 'snow-night-winter',
      nodeEnv: 'production',
    });
    expect(resolvedInProd.isOverride).toBe(false);
    expect(resolvedInProd.season).toBe('summer');
    expect(resolvedInProd.timeOfDay).toBe('day');
  });
});

describe('Per-Screen Distinct Photo Selection', () => {
  const scenarios: readonly { label: string; atmosphere: AtmosphericContext }[] = [
    {
      label: 'winter night snowfall',
      atmosphere: { weather: 'snow', timeOfDay: 'night', season: 'winter', isOverride: false },
    },
    {
      label: 'summer clear day',
      atmosphere: { weather: 'clear', timeOfDay: 'day', season: 'summer', isOverride: false },
    },
    {
      label: 'autumn rainy day',
      atmosphere: { weather: 'rain', timeOfDay: 'day', season: 'autumn', isOverride: false },
    },
  ];

  for (const scenario of scenarios) {
    it(`selects 5 distinct hero IDs across Chapter 3 screens for ${scenario.label}`, () => {
      const selectedIds = CHAPTER3_SCREEN_KEYS.map(
        (screenKey) => selectHeroForScreen(screenKey, scenario.atmosphere).id,
      );
      expect(new Set(selectedIds).size).toBe(CHAPTER3_SCREEN_KEYS.length);
    });
  }

  it('always selects true night photos for home, conditions, and guides at night', () => {
    const winterNight: AtmosphericContext = {
      weather: 'snow',
      timeOfDay: 'night',
      season: 'winter',
      isOverride: false,
    };

    for (const screenKey of ['home', 'conditions', 'guides'] as const) {
      const hero = selectHeroForScreen(screenKey, winterNight);
      expect(hero.timesOfDay).toContain('night');
    }
  });
});
