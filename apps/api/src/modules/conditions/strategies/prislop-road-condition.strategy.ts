import { CONDITION_KIND, CONDITION_SEVERITY, type ConditionSeverity } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AppConfigService } from '../../../core/config/app-config.service.js';
import type {
  ConditionFetcherStrategy,
  FetchedConditionData,
} from './condition-fetcher.strategy.js';
import { clamp, fetchOpenMeteoCurrent, roundToOneDecimal } from './open-meteo.util.js';

const OpenMeteoPrislopResponseSchema = z.object({
  current: z.object({
    temperature_2m: z.number().finite(),
    wind_speed_10m: z.number().finite().min(0),
    precipitation: z.number().finite().min(0),
    snowfall: z.number().finite().min(0).nullable().optional(),
    snow_depth: z.number().finite().min(0).nullable().optional(),
    weather_code: z.number().int().min(0).max(99),
    visibility: z.number().finite().min(0).nullable().optional(),
  }),
});

const FREEZING_RAIN_CODES = new Set([56, 57, 66, 67]);
const HEAVY_SNOW_CODES = new Set([75, 86]);
const ACTIVE_SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const FOG_CODES = new Set([45, 48]);

interface RoadAssessment {
  readonly severity: ConditionSeverity;
  readonly chainsRequired: boolean;
  readonly conditionCode: string;
  readonly summaryRo: string;
  readonly summaryEn: string;
  readonly summaryIt: string;
  readonly advisoryNote: string;
}

function assessPrislopRoad(metrics: {
  readonly temperatureC: number;
  readonly windKph: number;
  readonly precipitationMm: number;
  readonly snowfallCm: number;
  readonly snowDepthCm: number;
  readonly weatherCode: number;
  readonly visibilityMeters: number | null;
}): RoadAssessment {
  const isFreezingRain = FREEZING_RAIN_CODES.has(metrics.weatherCode);
  const isHeavySnow = HEAVY_SNOW_CODES.has(metrics.weatherCode);
  const isSnowing = ACTIVE_SNOW_CODES.has(metrics.weatherCode) || metrics.snowfallCm > 0;
  const isFog = FOG_CODES.has(metrics.weatherCode);
  const lowVisCritical = metrics.visibilityMeters !== null && metrics.visibilityMeters < 200;
  const lowVisWarning = metrics.visibilityMeters !== null && metrics.visibilityMeters < 500;
  const lowVisAdvisory = metrics.visibilityMeters !== null && metrics.visibilityMeters < 2000;

  const isBlizzardRisk =
    (isSnowing || metrics.snowDepthCm >= 10) && metrics.windKph >= 55 && metrics.temperatureC <= 0;

  const chainsRequired =
    isBlizzardRisk ||
    isFreezingRain ||
    isHeavySnow ||
    metrics.snowfallCm >= 1 ||
    (metrics.snowDepthCm >= 15 && metrics.temperatureC <= 1);

  if (isBlizzardRisk || metrics.weatherCode === 67 || lowVisCritical || metrics.windKph >= 80) {
    return {
      severity: CONDITION_SEVERITY.CRITICAL,
      chainsRequired,
      conditionCode: isBlizzardRisk
        ? 'blizzard_risk'
        : isFreezingRain
          ? 'freezing_rain_ice'
          : 'severe_mountain_pass',
      summaryRo: `Atenție maximă pe DN18 Pasul Prislop (1416m): condiții severe de trafic (${String(metrics.temperatureC)}°C, vânt ${String(metrics.windKph)} km/h).`,
      summaryEn: `Extreme caution on DN18 Prislop Pass (1416m): severe driving conditions (${String(metrics.temperatureC)}°C, wind ${String(metrics.windKph)} km/h).`,
      summaryIt: `Massima prudenza su DN18 Passo Prislop (1416m): condizioni stradali severe (${String(metrics.temperatureC)}°C, vento ${String(metrics.windKph)} km/h).`,
      advisoryNote: `Condiții meteo severe pe sectorul Borșa - Pasul Prislop (1416m); echipare completă de iarnă și lanțuri recomandate.`,
    };
  }

  if (chainsRequired || lowVisWarning || metrics.windKph >= 55) {
    const conditionCode = isFreezingRain
      ? 'freezing_rain_ice'
      : isHeavySnow || metrics.snowfallCm >= 1
        ? 'heavy_snow_road'
        : lowVisWarning
          ? 'dense_fog_pass'
          : 'snow_covered_road';

    return {
      severity: CONDITION_SEVERITY.WARNING,
      chainsRequired,
      conditionCode,
      summaryRo: `DN18 Pasul Prislop (1416m) circulabil în condiții de iarnă; ${chainsRequired ? 'se recomandă lanțuri antiderapante' : 'vizibilitate redusă sau vânt puternic'} (${String(metrics.temperatureC)}°C).`,
      summaryEn: `DN18 Prislop Pass (1416m) passable in winter conditions; ${chainsRequired ? 'snow chains are recommended' : 'reduced visibility or strong wind'} (${String(metrics.temperatureC)}°C).`,
      summaryIt: `DN18 Passo Prislop (1416m) percorribile in condizioni invernali; ${chainsRequired ? 'catene da neve consigliate' : 'visibilità ridotta o vento forte'} (${String(metrics.temperatureC)}°C).`,
      advisoryNote: `Carosabil de iarnă pe sectorul Borșa - Pasul Prislop (1416m), strat zăpadă ${String(metrics.snowDepthCm)} cm, vânt ${String(metrics.windKph)} km/h.`,
    };
  }

  if (
    metrics.temperatureC <= 1 ||
    isSnowing ||
    isFog ||
    lowVisAdvisory ||
    metrics.precipitationMm > 0 ||
    metrics.windKph >= 35
  ) {
    const isWinterTemp = metrics.temperatureC <= 1 || metrics.snowDepthCm > 0;
    const conditionCode = isFog ? 'fog_pass' : isWinterTemp ? 'wet_winter_road' : 'wet_road';

    return {
      severity: CONDITION_SEVERITY.ADVISORY,
      chainsRequired: false,
      conditionCode,
      summaryRo: `DN18 Pasul Prislop (1416m) este deschis circulației; ${isWinterTemp ? 'se recomandă anvelope de iarnă' : 'carosabil umed sau ceață'} (${String(metrics.temperatureC)}°C).`,
      summaryEn: `DN18 Prislop Pass (1416m) is open to traffic; ${isWinterTemp ? 'winter tires are recommended' : 'wet road or fog'} (${String(metrics.temperatureC)}°C).`,
      summaryIt: `DN18 Passo Prislop (1416m) è aperto al traffico; ${isWinterTemp ? 'consigliati pneumatici invernali' : 'strada bagnata o nebbia'} (${String(metrics.temperatureC)}°C).`,
      advisoryNote: `Atenție pe sectorul Borșa - Pasul Prislop (1416m): ${String(metrics.temperatureC)}°C, precipitații ${String(metrics.precipitationMm)} mm, vânt ${String(metrics.windKph)} km/h.`,
    };
  }

  return {
    severity: CONDITION_SEVERITY.NORMAL,
    chainsRequired: false,
    conditionCode: 'clear_mountain_road',
    summaryRo: `DN18 Pasul Prislop (1416m) este deschis în condiții normale de circulație (${String(metrics.temperatureC)}°C, vânt ${String(metrics.windKph)} km/h).`,
    summaryEn: `DN18 Prislop Pass (1416m) is open with normal driving conditions (${String(metrics.temperatureC)}°C, wind ${String(metrics.windKph)} km/h).`,
    summaryIt: `DN18 Passo Prislop (1416m) è aperto in condizioni normali di circolazione (${String(metrics.temperatureC)}°C, vento ${String(metrics.windKph)} km/h).`,
    advisoryNote: `Trafic normal pe sectorul Borșa - Pasul Prislop (1416m).`,
  };
}

@Injectable()
export class PrislopRoadConditionStrategy implements ConditionFetcherStrategy {
  public readonly kind = CONDITION_KIND.ROAD_PRISLOP;

  public constructor(private readonly config: AppConfigService) {}

  public async fetch(): Promise<FetchedConditionData> {
    const { current } = await fetchOpenMeteoCurrent(
      {
        apiUrl: this.config.conditionsWeatherApiUrl,
        latitude: this.config.conditionsPrislopLatitude,
        longitude: this.config.conditionsPrislopLongitude,
        currentFields: [
          'temperature_2m',
          'wind_speed_10m',
          'precipitation',
          'snowfall',
          'snow_depth',
          'weather_code',
          'visibility',
        ],
        timeoutMs: this.config.conditionsWeatherTimeoutMs,
      },
      OpenMeteoPrislopResponseSchema,
      'prislop-road',
    );

    const temperatureC = clamp(roundToOneDecimal(current.temperature_2m), -60, 60);
    const windKph = clamp(roundToOneDecimal(current.wind_speed_10m), 0, 300);
    const precipitationMm = clamp(roundToOneDecimal(current.precipitation), 0, 500);
    const snowfallCm = clamp(roundToOneDecimal(current.snowfall ?? 0), 0, 500);
    const snowDepthCm = clamp(roundToOneDecimal((current.snow_depth ?? 0) * 100), 0, 1000);
    const visibilityMeters =
      current.visibility !== undefined && current.visibility !== null
        ? clamp(Math.round(current.visibility), 0, 50000)
        : null;

    const assessment = assessPrislopRoad({
      temperatureC,
      windKph,
      precipitationMm,
      snowfallCm,
      snowDepthCm,
      weatherCode: current.weather_code,
      visibilityMeters,
    });

    return {
      severity: assessment.severity,
      summaryRo: assessment.summaryRo,
      summaryEn: assessment.summaryEn,
      summaryIt: assessment.summaryIt,
      payload: {
        temperatureC,
        windKph,
        precipitationMm,
        snowDepthCm,
        roadOpen: true,
        chainsRequired: assessment.chainsRequired,
        visibilityMeters,
        conditionCode: assessment.conditionCode,
        advisoryNote: assessment.advisoryNote,
      },
    };
  }
}
