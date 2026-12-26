import { CONDITION_KIND, CONDITION_SEVERITY, type ConditionSeverity } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AppConfigService } from '../../../core/config/app-config.service.js';
import type {
  ConditionFetcherStrategy,
  FetchedConditionData,
} from './condition-fetcher.strategy.js';
import { clamp, fetchOpenMeteoCurrent, roundToOneDecimal } from './open-meteo.util.js';

const OpenMeteoWeatherResponseSchema = z.object({
  current: z.object({
    temperature_2m: z.number().finite(),
    apparent_temperature: z.number().finite(),
    wind_speed_10m: z.number().finite().min(0),
    precipitation: z.number().finite().min(0),
    weather_code: z.number().int().min(0).max(99),
    visibility: z.number().finite().min(0).nullable().optional(),
  }),
});

interface WmoWeatherMapping {
  readonly code: string;
  readonly ro: string;
  readonly en: string;
  readonly it: string;
}

const DEFAULT_WMO_MAPPING: WmoWeatherMapping = {
  code: 'unknown',
  ro: 'Condiții meteo variabile',
  en: 'Variable weather conditions',
  it: 'Condizioni meteo variabili',
};

const WMO_WEATHER_MAP: Readonly<Record<number, WmoWeatherMapping>> = {
  0: { code: 'clear_sky', ro: 'Cer senin', en: 'Clear sky', it: 'Cielo sereno' },
  1: {
    code: 'mainly_clear',
    ro: 'Predominant senin',
    en: 'Mainly clear',
    it: 'Prevalentemente sereno',
  },
  2: {
    code: 'partly_cloudy',
    ro: 'Cer parțial noros',
    en: 'Partly cloudy',
    it: 'Parzialmente nuvoloso',
  },
  3: { code: 'overcast', ro: 'Cer acoperit', en: 'Overcast', it: 'Cielo coperto' },
  45: { code: 'fog', ro: 'Ceață', en: 'Fog', it: 'Nebbia' },
  48: { code: 'freezing_fog', ro: 'Ceață cu chiciură', en: 'Freezing fog', it: 'Nebbia con brina' },
  51: { code: 'light_drizzle', ro: 'Burniță slabă', en: 'Light drizzle', it: 'Pioviggine debole' },
  53: {
    code: 'moderate_drizzle',
    ro: 'Burniță moderată',
    en: 'Moderate drizzle',
    it: 'Pioviggine moderata',
  },
  55: { code: 'dense_drizzle', ro: 'Burniță densă', en: 'Dense drizzle', it: 'Pioviggine intensa' },
  56: {
    code: 'light_freezing_drizzle',
    ro: 'Burniță slabă cu polei',
    en: 'Light freezing drizzle',
    it: 'Pioviggine gelata debole',
  },
  57: {
    code: 'dense_freezing_drizzle',
    ro: 'Burniță densă cu polei',
    en: 'Dense freezing drizzle',
    it: 'Pioviggine gelata intensa',
  },
  61: { code: 'slight_rain', ro: 'Ploaie slabă', en: 'Slight rain', it: 'Pioggia debole' },
  63: { code: 'moderate_rain', ro: 'Ploaie moderată', en: 'Moderate rain', it: 'Pioggia moderata' },
  65: { code: 'heavy_rain', ro: 'Ploaie torențială', en: 'Heavy rain', it: 'Pioggia forte' },
  66: {
    code: 'light_freezing_rain',
    ro: 'Ploaie înghețată slabă',
    en: 'Light freezing rain',
    it: 'Pioggia gelata debole',
  },
  67: {
    code: 'heavy_freezing_rain',
    ro: 'Ploaie înghețată puternică',
    en: 'Heavy freezing rain',
    it: 'Pioggia gelata forte',
  },
  71: { code: 'slight_snow', ro: 'Ninsoare slabă', en: 'Slight snowfall', it: 'Nevicata debole' },
  73: {
    code: 'moderate_snow',
    ro: 'Ninsoare moderată',
    en: 'Moderate snowfall',
    it: 'Nevicata moderata',
  },
  75: {
    code: 'heavy_snow',
    ro: 'Ninsoare abundentă',
    en: 'Heavy snowfall',
    it: 'Nevicata abbondante',
  },
  77: { code: 'snow_grains', ro: 'Grăunțe de zăpadă', en: 'Snow grains', it: 'Nevischio' },
  80: {
    code: 'slight_rain_showers',
    ro: 'Averse slabe de ploaie',
    en: 'Slight rain showers',
    it: 'Rovesci di pioggia deboli',
  },
  81: {
    code: 'moderate_rain_showers',
    ro: 'Averse moderate de ploaie',
    en: 'Moderate rain showers',
    it: 'Rovesci di pioggia moderati',
  },
  82: {
    code: 'violent_rain_showers',
    ro: 'Averse puternice de ploaie',
    en: 'Violent rain showers',
    it: 'Rovesci di pioggia intensi',
  },
  85: {
    code: 'slight_snow_showers',
    ro: 'Averse slabe de ninsoare',
    en: 'Slight snow showers',
    it: 'Rovesci di neve deboli',
  },
  86: {
    code: 'heavy_snow_showers',
    ro: 'Averse puternice de ninsoare',
    en: 'Heavy snow showers',
    it: 'Rovesci di neve intensi',
  },
  95: {
    code: 'thunderstorm',
    ro: 'Furtună cu descărcări electrice',
    en: 'Thunderstorm',
    it: 'Temporale',
  },
  96: {
    code: 'thunderstorm_slight_hail',
    ro: 'Furtună cu grindină slabă',
    en: 'Thunderstorm with slight hail',
    it: 'Temporale con grandine debole',
  },
  99: {
    code: 'thunderstorm_heavy_hail',
    ro: 'Furtună cu grindină puternică',
    en: 'Thunderstorm with heavy hail',
    it: 'Temporale con grandine forte',
  },
};

const CRITICAL_WMO_CODES = new Set([67, 96, 99]);
const WARNING_WMO_CODES = new Set([56, 57, 65, 66, 75, 82, 86, 95]);
const ADVISORY_WMO_CODES = new Set([45, 48, 55, 63, 73, 81, 85]);

function deriveSeverity(metrics: {
  readonly weatherCode: number;
  readonly temperatureC: number;
  readonly windKph: number;
  readonly precipitationMm: number;
  readonly visibilityMeters: number | null;
}): ConditionSeverity {
  if (
    CRITICAL_WMO_CODES.has(metrics.weatherCode) ||
    metrics.windKph >= 85 ||
    metrics.temperatureC <= -20 ||
    metrics.temperatureC >= 38 ||
    (metrics.visibilityMeters !== null && metrics.visibilityMeters < 200)
  ) {
    return CONDITION_SEVERITY.CRITICAL;
  }

  if (
    WARNING_WMO_CODES.has(metrics.weatherCode) ||
    metrics.windKph >= 55 ||
    metrics.temperatureC <= -12 ||
    metrics.temperatureC >= 33 ||
    metrics.precipitationMm >= 10 ||
    (metrics.visibilityMeters !== null && metrics.visibilityMeters < 500)
  ) {
    return CONDITION_SEVERITY.WARNING;
  }

  if (
    ADVISORY_WMO_CODES.has(metrics.weatherCode) ||
    metrics.windKph >= 35 ||
    metrics.temperatureC <= -5 ||
    metrics.precipitationMm >= 2 ||
    (metrics.visibilityMeters !== null && metrics.visibilityMeters < 2000)
  ) {
    return CONDITION_SEVERITY.ADVISORY;
  }

  return CONDITION_SEVERITY.NORMAL;
}

@Injectable()
export class WeatherConditionStrategy implements ConditionFetcherStrategy {
  public readonly kind = CONDITION_KIND.WEATHER;

  public constructor(private readonly config: AppConfigService) {}

  public async fetch(): Promise<FetchedConditionData> {
    const { current } = await fetchOpenMeteoCurrent(
      {
        apiUrl: this.config.conditionsWeatherApiUrl,
        latitude: this.config.conditionsWeatherLatitude,
        longitude: this.config.conditionsWeatherLongitude,
        currentFields: [
          'temperature_2m',
          'apparent_temperature',
          'wind_speed_10m',
          'precipitation',
          'weather_code',
          'visibility',
        ],
        timeoutMs: this.config.conditionsWeatherTimeoutMs,
      },
      OpenMeteoWeatherResponseSchema,
      'weather',
    );

    const temperatureC = clamp(roundToOneDecimal(current.temperature_2m), -60, 60);
    const feelsLikeC = clamp(roundToOneDecimal(current.apparent_temperature), -70, 65);
    const windKph = clamp(roundToOneDecimal(current.wind_speed_10m), 0, 300);
    const precipitationMm = clamp(roundToOneDecimal(current.precipitation), 0, 500);
    const visibilityMeters =
      current.visibility !== undefined && current.visibility !== null
        ? clamp(Math.round(current.visibility), 0, 50000)
        : null;

    const weather = WMO_WEATHER_MAP[current.weather_code] ?? DEFAULT_WMO_MAPPING;
    const severity = deriveSeverity({
      weatherCode: current.weather_code,
      temperatureC,
      windKph,
      precipitationMm,
      visibilityMeters,
    });

    return {
      severity,
      summaryRo: `${weather.ro} în Borșa, ${String(temperatureC)}°C (resimțită ${String(feelsLikeC)}°C), vânt ${String(windKph)} km/h.`,
      summaryEn: `${weather.en} in Borșa, ${String(temperatureC)}°C (feels like ${String(feelsLikeC)}°C), wind ${String(windKph)} km/h.`,
      summaryIt: `${weather.it} a Borșa, ${String(temperatureC)}°C (percepita ${String(feelsLikeC)}°C), vento ${String(windKph)} km/h.`,
      payload: {
        temperatureC,
        feelsLikeC,
        windKph,
        precipitationMm,
        visibilityMeters,
        conditionCode: weather.code,
      },
    };
  }
}
