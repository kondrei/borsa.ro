import { CONDITION_KIND, CONDITION_SEVERITY } from '@borsa/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfigService } from '../../src/core/config/app-config.service.js';
import { SnowConditionStrategy } from '../../src/modules/conditions/strategies/snow-condition.strategy.js';

function createConfig(): AppConfigService {
  return {
    conditionsWeatherApiUrl: 'https://api.open-meteo.com/v1/forecast',
    conditionsSnowLatitude: 47.6431,
    conditionsSnowLongitude: 24.8086,
    conditionsWeatherTimeoutMs: 5000,
  } as unknown as AppConfigService;
}

describe('SnowConditionStrategy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live snow data from Open-Meteo and converts snow_depth from meters to centimeters', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          current: {
            temperature_2m: -3.2,
            snow_depth: 0.65,
            snowfall: 0,
            wind_speed_10m: 14.5,
            weather_code: 2,
            visibility: 12000,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const strategy = new SnowConditionStrategy(createConfig());
    const result = await strategy.fetch();

    expect(strategy.kind).toBe(CONDITION_KIND.SNOW);
    const requestedUrl = fetchSpy.mock.calls[0]?.[0] as URL;
    expect(requestedUrl.searchParams.get('latitude')).toBe('47.6431');
    expect(requestedUrl.searchParams.get('longitude')).toBe('24.8086');
    expect(requestedUrl.searchParams.get('current')).toContain('snow_depth');

    expect(result.severity).toBe(CONDITION_SEVERITY.NORMAL);
    expect(result.payload).toEqual({
      temperatureC: -3.2,
      windKph: 14.5,
      snowDepthCm: 65,
      slopesOpen: null,
      slopesTotal: null,
      visibilityMeters: 12000,
      conditionCode: 'packed_powder',
    });
    expect(result.summaryRo).toContain('65 cm');
    expect(result.summaryEn).toContain('65 cm');
    expect(result.summaryIt).toContain('65 cm');
  });

  it('classifies heavy snowfall and high winds as WARNING or CRITICAL', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: {
              temperature_2m: -6,
              snow_depth: 0.8,
              snowfall: 2.5,
              wind_speed_10m: 58,
              weather_code: 75,
              visibility: 600,
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: {
              temperature_2m: -22,
              snow_depth: 1.1,
              snowfall: 0,
              wind_speed_10m: 85,
              weather_code: 3,
              visibility: 150,
            },
          }),
          { status: 200 },
        ),
      );

    const strategy = new SnowConditionStrategy(createConfig());

    const warningRes = await strategy.fetch();
    expect(warningRes.severity).toBe(CONDITION_SEVERITY.WARNING);
    expect(warningRes.payload.conditionCode).toBe('fresh_powder');

    const criticalRes = await strategy.fetch();
    expect(criticalRes.severity).toBe(CONDITION_SEVERITY.CRITICAL);
  });
});
