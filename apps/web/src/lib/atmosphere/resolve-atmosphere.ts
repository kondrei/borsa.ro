import type { ConditionOverviewResponse, ConditionSnapshotResponse } from '@borsa/shared';

export const ATMOSPHERE_WEATHERS = [
  'clear',
  'cloudy',
  'rain',
  'snow',
  'fog_mist',
  'storm',
] as const;
export type AtmosphereWeather = (typeof ATMOSPHERE_WEATHERS)[number];

export const ATMOSPHERE_TIMES_OF_DAY = ['dawn', 'day', 'dusk', 'night'] as const;
export type AtmosphereTimeOfDay = (typeof ATMOSPHERE_TIMES_OF_DAY)[number];

export const ATMOSPHERE_SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type AtmosphereSeason = (typeof ATMOSPHERE_SEASONS)[number];

export interface AtmosphericContext {
  weather: AtmosphereWeather;
  timeOfDay: AtmosphereTimeOfDay;
  season: AtmosphereSeason;
  isOverride: boolean;
}

export interface ResolveAtmosphereOptions {
  now?: Date | undefined;
  conditions?: ConditionOverviewResponse | readonly ConditionSnapshotResponse[] | null | undefined;
  overrideParam?: string | readonly string[] | null | undefined;
  nodeEnv?: string | undefined;
}

const BUCHAREST_TIMEZONE = 'Europe/Bucharest';

function extractBucharestParts(date: Date): { month: number; hour: number } {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: BUCHAREST_TIMEZONE,
    month: 'numeric',
    hour: 'numeric',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  let month = 1;
  let hour = 12;

  for (const part of parts) {
    if (part.type === 'month') {
      const parsedMonth = Number.parseInt(part.value, 10);
      if (Number.isFinite(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12) {
        month = parsedMonth;
      }
    } else if (part.type === 'hour') {
      const parsedHour = Number.parseInt(part.value, 10);
      if (Number.isFinite(parsedHour)) {
        hour = parsedHour === 24 ? 0 : parsedHour;
      }
    }
  }

  return { month, hour };
}

export function resolveBucharestSeason(date: Date = new Date()): AtmosphereSeason {
  const { month } = extractBucharestParts(date);
  if (month === 12 || month === 1 || month === 2) {
    return 'winter';
  }
  if (month >= 3 && month <= 5) {
    return 'spring';
  }
  if (month >= 6 && month <= 8) {
    return 'summer';
  }
  return 'autumn';
}

export function resolveBucharestTimeOfDay(
  date: Date = new Date(),
  season: AtmosphereSeason = resolveBucharestSeason(date),
): AtmosphereTimeOfDay {
  const { hour } = extractBucharestParts(date);

  if (season === 'winter') {
    if (hour >= 7 && hour <= 8) {
      return 'dawn';
    }
    if (hour >= 9 && hour <= 15) {
      return 'day';
    }
    if (hour >= 16 && hour <= 17) {
      return 'dusk';
    }
    return 'night';
  }

  if (season === 'summer') {
    if (hour >= 5 && hour <= 6) {
      return 'dawn';
    }
    if (hour >= 7 && hour <= 19) {
      return 'day';
    }
    if (hour >= 20 && hour <= 21) {
      return 'dusk';
    }
    return 'night';
  }

  if (hour >= 6 && hour <= 7) {
    return 'dawn';
  }
  if (hour >= 8 && hour <= 17) {
    return 'day';
  }
  if (hour >= 18 && hour <= 19) {
    return 'dusk';
  }
  return 'night';
}

function normalizeSnapshots(
  conditions?: ConditionOverviewResponse | readonly ConditionSnapshotResponse[] | null,
): readonly ConditionSnapshotResponse[] {
  if (!conditions) {
    return [];
  }
  if (Array.isArray(conditions)) {
    return conditions;
  }
  return (conditions as ConditionOverviewResponse).items;
}

function buildTextCorpus(snapshot: ConditionSnapshotResponse | undefined): string {
  if (!snapshot) {
    return '';
  }
  const fields = [
    snapshot.payload.conditionCode,
    snapshot.payload.advisoryNote,
    snapshot.summaryRo,
    snapshot.summaryEn,
    snapshot.summaryIt,
  ];
  return fields
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join(' ')
    .toLowerCase();
}

export function resolveWeatherFromConditions(
  conditions: ConditionOverviewResponse | readonly ConditionSnapshotResponse[] | null | undefined,
  season: AtmosphereSeason,
): AtmosphereWeather {
  const items = normalizeSnapshots(conditions);
  if (items.length === 0) {
    return 'clear';
  }

  const weatherSnap = items.find((item) => item.kind === 'weather');
  const snowSnap = items.find((item) => item.kind === 'snow');
  const roadSnap = items.find((item) => item.kind === 'road_prislop');

  const weatherText = buildTextCorpus(weatherSnap);
  const roadText = buildTextCorpus(roadSnap);
  const combinedText = `${weatherText} ${roadText}`.trim();

  const tempC = weatherSnap?.payload.temperatureC ?? roadSnap?.payload.temperatureC ?? null;
  const windKph = weatherSnap?.payload.windKph ?? null;
  const precipitationMm = weatherSnap?.payload.precipitationMm ?? null;
  const visibilityMeters =
    weatherSnap?.payload.visibilityMeters ?? roadSnap?.payload.visibilityMeters ?? null;
  const snowDepthCm = snowSnap?.payload.snowDepthCm ?? weatherSnap?.payload.snowDepthCm ?? null;

  // 1. Storm / blizzard
  if (
    /\b(storm|thunder|lightning|blizzard|gale|viscol|furtun|temporal)/.test(combinedText) ||
    (weatherSnap?.severity === 'critical' && (windKph === null || windKph >= 50)) ||
    (windKph !== null && windKph >= 65 && precipitationMm !== null && precipitationMm > 0)
  ) {
    return 'storm';
  }

  // 2. Active snowfall or freezing precipitation
  if (
    /\b(snow|flurr|sleet|ninsoar|ninge|fulguial|neve|nevic)/.test(weatherText) ||
    (precipitationMm !== null && precipitationMm > 0 && tempC !== null && tempC <= 1)
  ) {
    return 'snow';
  }

  // 3. Fog / mist
  if (
    /\b(fog|mist|haze|cea[tț]|ce[tț]os|negur|nebbi)/.test(combinedText) ||
    (visibilityMeters !== null && visibilityMeters <= 1000)
  ) {
    return 'fog_mist';
  }

  // 4. Rain / drizzle / showers
  if (
    /\b(rain|drizzle|shower|ploai|ploi|plou|avers|pioggi)/.test(weatherText) ||
    (precipitationMm !== null && precipitationMm > 0)
  ) {
    return 'rain';
  }

  // 5. Cloudy / overcast
  if (/\b(cloud|overcast|noros|nori|nor\b|înnor|innor|nuvol)/.test(weatherText)) {
    return 'cloudy';
  }

  // 6. Winter snow-cover fallback when weather snapshot is absent or unclear
  if (season === 'winter' && snowDepthCm !== null && snowDepthCm > 0 && !weatherSnap) {
    return 'snow';
  }

  return 'clear';
}

function isAtmosphereWeather(value: string): value is AtmosphereWeather {
  return (ATMOSPHERE_WEATHERS as readonly string[]).includes(value);
}

function isAtmosphereTimeOfDay(value: string): value is AtmosphereTimeOfDay {
  return (ATMOSPHERE_TIMES_OF_DAY as readonly string[]).includes(value);
}

function isAtmosphereSeason(value: string): value is AtmosphereSeason {
  return (ATMOSPHERE_SEASONS as readonly string[]).includes(value);
}

export function parseDevAtmosphereOverride(
  overrideParam: string | readonly string[] | null | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): AtmosphericContext | null {
  if (nodeEnv === 'production') {
    return null;
  }

  const raw = Array.isArray(overrideParam) ? overrideParam[0] : overrideParam;
  if (typeof raw !== 'string') {
    return null;
  }

  const normalized = raw.trim().toLowerCase();
  if (normalized.length === 0) {
    return null;
  }

  const parts = normalized.split('-');
  if (parts.length !== 3) {
    return null;
  }

  const [weather, timeOfDay, season] = parts;
  if (
    weather === undefined ||
    timeOfDay === undefined ||
    season === undefined ||
    !isAtmosphereWeather(weather) ||
    !isAtmosphereTimeOfDay(timeOfDay) ||
    !isAtmosphereSeason(season)
  ) {
    return null;
  }

  return {
    weather,
    timeOfDay,
    season,
    isOverride: true,
  };
}

export function resolveAtmosphere(options: ResolveAtmosphereOptions = {}): AtmosphericContext {
  const override = parseDevAtmosphereOverride(options.overrideParam, options.nodeEnv);
  if (override) {
    return override;
  }

  const now = options.now ?? new Date();
  const season = resolveBucharestSeason(now);
  const timeOfDay = resolveBucharestTimeOfDay(now, season);
  const weather = resolveWeatherFromConditions(options.conditions, season);

  return {
    weather,
    timeOfDay,
    season,
    isOverride: false,
  };
}
