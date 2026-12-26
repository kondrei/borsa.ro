import { CONDITION_KIND, CONDITION_SEVERITY } from '@borsa/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfigService } from '../../src/core/config/app-config.service.js';
import { PrislopRoadConditionStrategy } from '../../src/modules/conditions/strategies/prislop-road-condition.strategy.js';

function createConfig(): AppConfigService {
  return {
    conditionsWeatherApiUrl: 'https://api.open-meteo.com/v1/forecast',
    conditionsPrislopLatitude: 47.6083,
    conditionsPrislopLongitude: 24.8539,
    conditionsWeatherTimeoutMs: 5000,
  } as unknown as AppConfigService;
}

describe('PrislopRoadConditionStrategy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live Pasul Prislop weather and derives winter road advisory', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          current: {
            temperature_2m: -1.5,
            wind_speed_10m: 18,
            precipitation: 0.4,
            snowfall: 0,
            snow_depth: 0.08,
            weather_code: 3,
            visibility: 6000,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const strategy = new PrislopRoadConditionStrategy(createConfig());
    const result = await strategy.fetch();

    expect(strategy.kind).toBe(CONDITION_KIND.ROAD_PRISLOP);
    const requestedUrl = fetchSpy.mock.calls[0]?.[0] as URL;
    expect(requestedUrl.searchParams.get('latitude')).toBe('47.6083');
    expect(requestedUrl.searchParams.get('longitude')).toBe('24.8539');

    expect(result.severity).toBe(CONDITION_SEVERITY.ADVISORY);
    expect(result.payload.roadOpen).toBe(true);
    expect(result.payload.chainsRequired).toBe(false);
    expect(result.payload.conditionCode).toBe('wet_winter_road');
    expect(result.payload.snowDepthCm).toBe(8);
    expect(result.summaryRo).toContain('Pasul Prislop');
  });

  it('flags chainsRequired and WARNING/CRITICAL during heavy snow or blizzard conditions', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: {
              temperature_2m: -3,
              wind_speed_10m: 25,
              precipitation: 3,
              snowfall: 2.2,
              snow_depth: 0.3,
              weather_code: 75,
              visibility: 900,
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: {
              temperature_2m: -8,
              wind_speed_10m: 68,
              precipitation: 4,
              snowfall: 3.5,
              snow_depth: 0.45,
              weather_code: 75,
              visibility: 150,
            },
          }),
          { status: 200 },
        ),
      );

    const strategy = new PrislopRoadConditionStrategy(createConfig());

    const warningRes = await strategy.fetch();
    expect(warningRes.severity).toBe(CONDITION_SEVERITY.WARNING);
    expect(warningRes.payload.chainsRequired).toBe(true);
    expect(warningRes.payload.conditionCode).toBe('heavy_snow_road');

    const criticalRes = await strategy.fetch();
    expect(criticalRes.severity).toBe(CONDITION_SEVERITY.CRITICAL);
    expect(criticalRes.payload.chainsRequired).toBe(true);
    expect(criticalRes.payload.conditionCode).toBe('blizzard_risk');
  });
});
