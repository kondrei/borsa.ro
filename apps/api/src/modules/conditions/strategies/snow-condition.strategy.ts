import { CONDITION_KIND, CONDITION_SEVERITY, type ConditionSeverity } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AppConfigService } from '../../../core/config/app-config.service.js';
import type {
  ConditionFetcherStrategy,
  FetchedConditionData,
} from './condition-fetcher.strategy.js';
import { clamp, fetchOpenMeteoCurrent, roundToOneDecimal } from './open-meteo.util.js';

const OpenMeteoSnowResponseSchema = z.object({
  current: z.object({
    temperature_2m: z.number().finite(),
    snow_depth: z.number().finite().min(0).nullable().optional(),
    snowfall: z.number().finite().min(0).nullable().optional(),
    wind_speed_10m: z.number().finite().min(0),
    weather_code: z.number().int().min(0).max(99),
    visibility: z.number().finite().min(0).nullable().optional(),
  }),
});

const FREEZING_RAIN_CODES = new Set([56, 57, 66, 67]);
const HEAVY_SNOW_CODES = new Set([75, 86]);
const ACTIVE_SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

interface SnowProfile {
  readonly conditionCode: string;
  readonly ro: string;
  readonly en: string;
  readonly it: string;
}

function classifySnowProfile(metrics: {
  readonly snowDepthCm: number;
  readonly snowfallCm: number;
  readonly temperatureC: number;
  readonly weatherCode: number;
}): SnowProfile {
  if (FREEZING_RAIN_CODES.has(metrics.weatherCode)) {
    return {
      conditionCode: 'icy_conditions',
      ro: 'Condiții de polei și gheață pe pârtiile din Borșa',
      en: 'Icy conditions on Borșa ski slopes',
      it: 'Condizioni di ghiaccio sulle piste da sci di Borșa',
    };
  }

  if (
    metrics.snowDepthCm < 2 &&
    metrics.snowfallCm === 0 &&
    !ACTIVE_SNOW_CODES.has(metrics.weatherCode)
  ) {
    return {
      conditionCode: 'no_snow',
      ro: 'Fără strat natural de zăpadă în zona pârtiilor din Borșa',
      en: 'No natural snowpack in the Borșa ski area',
      it: 'Nessun manto nevoso naturale nella zona sciistica di Borșa',
    };
  }

  if (metrics.snowfallCm >= 1 || HEAVY_SNOW_CODES.has(metrics.weatherCode)) {
    return {
      conditionCode: 'fresh_powder',
      ro: 'Ninsoare activă și zăpadă proaspătă în zona pârtiilor din Borșa',
      en: 'Active snowfall and fresh powder in the Borșa ski area',
      it: 'Nevicata attiva e neve fresca nella zona sciistica di Borșa',
    };
  }

  if (ACTIVE_SNOW_CODES.has(metrics.weatherCode) || metrics.snowfallCm > 0) {
    return {
      conditionCode: 'snowing',
      ro: 'Ninge ușor pe pârtiile din Borșa',
      en: 'Light snow falling on Borșa ski slopes',
      it: 'Nevica leggermente sulle piste da sci di Borșa',
    };
  }

  if (metrics.temperatureC > 2) {
    return {
      conditionCode: 'wet_snow',
      ro: 'Strat de zăpadă umedă în zona pârtiilor din Borșa',
      en: 'Wet snowpack in the Borșa ski area',
      it: 'Manto nevoso umido nella zona sciistica di Borșa',
    };
  }

  return {
    conditionCode: 'packed_powder',
    ro: 'Strat de zăpadă stabil în zona pârtiilor din Borșa',
    en: 'Stable snowpack in the Borșa ski area',
    it: 'Manto nevoso stabile nella zona sciistica di Borșa',
  };
}

function deriveSnowSeverity(metrics: {
  readonly weatherCode: number;
  readonly temperatureC: number;
  readonly windKph: number;
  readonly visibilityMeters: number | null;
}): ConditionSeverity {
  if (
    metrics.windKph >= 80 ||
    metrics.temperatureC <= -20 ||
    metrics.weatherCode === 67 ||
    (metrics.visibilityMeters !== null && metrics.visibilityMeters < 200)
  ) {
    return CONDITION_SEVERITY.CRITICAL;
  }

  if (
    FREEZING_RAIN_CODES.has(metrics.weatherCode) ||
    HEAVY_SNOW_CODES.has(metrics.weatherCode) ||
    metrics.windKph >= 55 ||
    metrics.temperatureC <= -14 ||
    (metrics.visibilityMeters !== null && metrics.visibilityMeters < 500)
  ) {
    return CONDITION_SEVERITY.WARNING;
  }

  if (
    metrics.windKph >= 35 ||
    metrics.temperatureC <= -8 ||
    (metrics.visibilityMeters !== null && metrics.visibilityMeters < 1500)
  ) {
    return CONDITION_SEVERITY.ADVISORY;
  }

  return CONDITION_SEVERITY.NORMAL;
}

@Injectable()
export class SnowConditionStrategy implements ConditionFetcherStrategy {
  public readonly kind = CONDITION_KIND.SNOW;

  public constructor(private readonly config: AppConfigService) {}

  public async fetch(): Promise<FetchedConditionData> {
    const { current } = await fetchOpenMeteoCurrent(
      {
        apiUrl: this.config.conditionsWeatherApiUrl,
        latitude: this.config.conditionsSnowLatitude,
        longitude: this.config.conditionsSnowLongitude,
        currentFields: [
          'temperature_2m',
          'snow_depth',
          'snowfall',
          'wind_speed_10m',
          'weather_code',
          'visibility',
        ],
        timeoutMs: this.config.conditionsWeatherTimeoutMs,
      },
      OpenMeteoSnowResponseSchema,
      'snow',
    );

    const temperatureC = clamp(roundToOneDecimal(current.temperature_2m), -60, 60);
    // Open-Meteo returns snow_depth in meters; convert to centimeters.
    const snowDepthCm = clamp(roundToOneDecimal((current.snow_depth ?? 0) * 100), 0, 1000);
    const snowfallCm = clamp(roundToOneDecimal(current.snowfall ?? 0), 0, 500);
    const windKph = clamp(roundToOneDecimal(current.wind_speed_10m), 0, 300);
    const visibilityMeters =
      current.visibility !== undefined && current.visibility !== null
        ? clamp(Math.round(current.visibility), 0, 50000)
        : null;

    const profile = classifySnowProfile({
      snowDepthCm,
      snowfallCm,
      temperatureC,
      weatherCode: current.weather_code,
    });
    const severity = deriveSnowSeverity({
      weatherCode: current.weather_code,
      temperatureC,
      windKph,
      visibilityMeters,
    });

    return {
      severity,
      summaryRo: `${profile.ro}: strat ${String(snowDepthCm)} cm, ${String(temperatureC)}°C, vânt ${String(windKph)} km/h.`,
      summaryEn: `${profile.en}: snow depth ${String(snowDepthCm)} cm, ${String(temperatureC)}°C, wind ${String(windKph)} km/h.`,
      summaryIt: `${profile.it}: neve ${String(snowDepthCm)} cm, ${String(temperatureC)}°C, vento ${String(windKph)} km/h.`,
      payload: {
        temperatureC,
        windKph,
        snowDepthCm,
        slopesOpen: null,
        slopesTotal: null,
        visibilityMeters,
        conditionCode: profile.conditionCode,
      },
    };
  }
}
