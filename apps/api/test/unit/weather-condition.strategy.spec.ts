import { CONDITION_KIND, CONDITION_SEVERITY } from '@borsa/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfigService } from '../../src/core/config/app-config.service.js';
import { WeatherConditionStrategy } from '../../src/modules/conditions/strategies/weather-condition.strategy.js';

function createConfig(): AppConfigService {
  return {
    conditionsWeatherApiUrl: 'https://api.open-meteo.com/v1/forecast',
    conditionsWeatherLatitude: 47.6553,
    conditionsWeatherLongitude: 24.6633,
    conditionsWeatherTimeoutMs: 5000,
  } as unknown as AppConfigService;
}

describe('WeatherConditionStrategy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live weather from Open-Meteo and maps payload, summaries, and normal severity', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          current: {
            temperature_2m: 4.36,
            apparent_temperature: 1.84,
            wind_speed_10m: 11.42,
            precipitation: 0,
            weather_code: 2,
            visibility: 65000.4,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const strategy = new WeatherConditionStrategy(createConfig());
    const result = await strategy.fetch();

    expect(strategy.kind).toBe(CONDITION_KIND.WEATHER);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const requestedUrl = fetchSpy.mock.calls[0]?.[0];
    expect(requestedUrl).toBeInstanceOf(URL);
    const url = requestedUrl as URL;
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(url.searchParams.get('latitude')).toBe('47.6553');
    expect(url.searchParams.get('longitude')).toBe('24.6633');
    expect(url.searchParams.get('timezone')).toBe('Europe/Bucharest');
    expect(url.searchParams.get('current')).toBe(
      'temperature_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code,visibility',
    );

    expect(result.severity).toBe(CONDITION_SEVERITY.NORMAL);
    expect(result.summaryRo).toContain('Cer parțial noros în Borșa');
    expect(result.summaryRo).toContain('4.4°C');
    expect(result.summaryEn).toContain('Partly cloudy in Borșa');
    expect(result.summaryIt).toContain('Parzialmente nuvoloso a Borșa');
    expect(result.payload).toEqual({
      temperatureC: 4.4,
      feelsLikeC: 1.8,
      windKph: 11.4,
      precipitationMm: 0,
      visibilityMeters: 50000,
      conditionCode: 'partly_cloudy',
    });
  });

  it('classifies severe weather as WARNING or CRITICAL', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: {
              temperature_2m: -2.5,
              apparent_temperature: -9.1,
              wind_speed_10m: 62,
              precipitation: 4.5,
              weather_code: 75,
              visibility: 800,
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: {
              temperature_2m: 18,
              apparent_temperature: 17,
              wind_speed_10m: 40,
              precipitation: 15,
              weather_code: 99,
              visibility: 150,
            },
          }),
          { status: 200 },
        ),
      );

    const strategy = new WeatherConditionStrategy(createConfig());

    const warningResult = await strategy.fetch();
    expect(warningResult.severity).toBe(CONDITION_SEVERITY.WARNING);
    expect(warningResult.payload.conditionCode).toBe('heavy_snow');

    const criticalResult = await strategy.fetch();
    expect(criticalResult.severity).toBe(CONDITION_SEVERITY.CRITICAL);
    expect(criticalResult.payload.conditionCode).toBe('thunderstorm_heavy_hail');
  });

  it('throws when Open-Meteo returns a non-2xx HTTP status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Service Unavailable', { status: 503 }),
    );

    const strategy = new WeatherConditionStrategy(createConfig());

    await expect(strategy.fetch()).rejects.toThrow(/HTTP 503/);
  });

  it('throws when Open-Meteo returns a malformed payload', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ unexpected: true }), { status: 200 }),
    );

    const strategy = new WeatherConditionStrategy(createConfig());

    await expect(strategy.fetch()).rejects.toThrow(/unexpected payload/i);
  });
});
