import { z } from 'zod';
import rawManifest from '../../../public/images/heroes/heroes-manifest.json';
import {
  ATMOSPHERE_SEASONS,
  ATMOSPHERE_TIMES_OF_DAY,
  ATMOSPHERE_WEATHERS,
  type AtmosphereSeason,
  type AtmosphereTimeOfDay,
  type AtmosphereWeather,
  type AtmosphericContext,
} from './resolve-atmosphere';

export const CHAPTER3_SCREEN_KEYS = ['home', 'conditions', 'guides', 'category', 'tag'] as const;
export type Chapter3ScreenKey = (typeof CHAPTER3_SCREEN_KEYS)[number];

export const HERO_SCREEN_KEYS = [
  ...CHAPTER3_SCREEN_KEYS,
  'directory',
  'events',
  'community',
  'search',
  'account',
] as const;
export type HeroScreenKey = (typeof HERO_SCREEN_KEYS)[number];

export const SCRIM_STRENGTHS = ['light', 'medium', 'strong'] as const;
export type ScrimStrength = (typeof SCRIM_STRENGTHS)[number];

export const HeroCreditSchema = z.strictObject({
  photographerName: z.string().trim().min(1).max(120).optional(),
  portfolioUrl: z.string().trim().url().optional(),
  locationLabel: z.string().trim().min(1).max(120).optional(),
  isAiPlaceholder: z.boolean().optional(),
});
export type HeroCredit = z.infer<typeof HeroCreditSchema>;

export const HeroAltSchema = z.strictObject({
  ro: z.string().trim().min(1),
  en: z.string().trim().min(1),
  it: z.string().trim().min(1),
});
export type HeroAlt = z.infer<typeof HeroAltSchema>;

export const HeroAssetSchema = z.strictObject({
  id: z.string().trim().min(1),
  src: z
    .string()
    .trim()
    .refine(
      (value) => value.startsWith('/') || value.startsWith('https://'),
      'Hero src must be a relative public path or HTTPS URL',
    ),
  screenKey: z.enum(HERO_SCREEN_KEYS),
  weathers: z.array(z.enum(ATMOSPHERE_WEATHERS)).min(1),
  timesOfDay: z.array(z.enum(ATMOSPHERE_TIMES_OF_DAY)).min(1),
  seasons: z.array(z.enum(ATMOSPHERE_SEASONS)).min(1),
  focalPoint: z.string().trim().min(1),
  scrimStrength: z.enum(SCRIM_STRENGTHS),
  credit: HeroCreditSchema.optional(),
  alt: HeroAltSchema,
});
export type HeroAsset = z.infer<typeof HeroAssetSchema>;

export const HeroManifestSchema = z
  .strictObject({
    description: z.string().trim().min(1),
    targetDirectory: z.string().trim().min(1),
    items: z.array(HeroAssetSchema).min(CHAPTER3_SCREEN_KEYS.length),
  })
  .refine(
    (manifest) => new Set(manifest.items.map((item) => item.id)).size === manifest.items.length,
    { message: 'Hero manifest item IDs must be unique' },
  );
export type HeroManifest = z.infer<typeof HeroManifestSchema>;

const ADJACENT_WEATHERS: Record<AtmosphereWeather, readonly AtmosphereWeather[]> = {
  clear: ['cloudy'],
  cloudy: ['clear', 'fog_mist', 'rain', 'snow'],
  rain: ['storm', 'cloudy', 'fog_mist'],
  snow: ['cloudy', 'fog_mist'],
  fog_mist: ['cloudy', 'rain', 'snow'],
  storm: ['rain', 'cloudy'],
};

const ADJACENT_TIMES: Record<AtmosphereTimeOfDay, readonly AtmosphereTimeOfDay[]> = {
  dawn: ['dusk', 'day'],
  day: ['dawn', 'dusk'],
  dusk: ['dawn', 'night'],
  night: ['dusk'],
};

const ADJACENT_SEASONS: Record<AtmosphereSeason, readonly AtmosphereSeason[]> = {
  winter: ['autumn', 'spring'],
  spring: ['summer', 'autumn'],
  summer: ['spring', 'autumn'],
  autumn: ['spring', 'winter'],
};

let cachedManifest: HeroManifest | null = null;

export function parseHeroManifest(input: unknown): HeroManifest {
  return HeroManifestSchema.parse(input);
}

export function getHeroManifest(): HeroManifest {
  if (!cachedManifest) {
    cachedManifest = parseHeroManifest(rawManifest);
  }
  return cachedManifest;
}

function scoreHeroAsset(
  item: HeroAsset,
  screenKey: HeroScreenKey,
  atmosphere: AtmosphericContext,
): number {
  let score = 0;

  // Time-of-day is the strongest visual cue (never show bright noon photos at night)
  if (item.timesOfDay.includes(atmosphere.timeOfDay)) {
    score += 70;
  } else if (item.timesOfDay.some((time) => ADJACENT_TIMES[atmosphere.timeOfDay].includes(time))) {
    score += 35;
  }

  if (item.weathers.includes(atmosphere.weather)) {
    score += 32;
  } else if (
    item.weathers.some((weather) => ADJACENT_WEATHERS[atmosphere.weather].includes(weather))
  ) {
    score += 14;
  }

  if (item.seasons.includes(atmosphere.season)) {
    score += 18;
  } else if (item.seasons.some((season) => ADJACENT_SEASONS[atmosphere.season].includes(season))) {
    score += 6;
  }

  if (item.screenKey === screenKey) {
    score += 10;
  }

  return score;
}

/**
 * Assigns a distinct hero photo to each screen in canonical priority order so that
 * `home`, `conditions`, `guides`, `category`, and `tag` (and forward-compatible screens)
 * always resolve to different images while remaining aligned to the same live atmosphere.
 */
export function selectAllHeroesForAtmosphere(
  atmosphere: AtmosphericContext,
  manifest: HeroManifest = getHeroManifest(),
): Record<HeroScreenKey, HeroAsset> {
  const usedIds = new Set<string>();
  const assignments = {} as Record<HeroScreenKey, HeroAsset>;

  for (const screenKey of HERO_SCREEN_KEYS) {
    let bestItem: HeroAsset | undefined;
    let bestScore = -1;

    for (const item of manifest.items) {
      if (usedIds.has(item.id)) {
        continue;
      }
      const score = scoreHeroAsset(item, screenKey, atmosphere);
      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }

    const fallback = bestItem ?? manifest.items[0];
    if (!fallback) {
      throw new Error('Hero manifest must contain at least one asset');
    }

    assignments[screenKey] = fallback;
    usedIds.add(fallback.id);
  }

  return assignments;
}

export function selectHeroForScreen(
  screenKey: HeroScreenKey,
  atmosphere: AtmosphericContext,
  manifest: HeroManifest = getHeroManifest(),
): HeroAsset {
  const assignments = selectAllHeroesForAtmosphere(atmosphere, manifest);
  return assignments[screenKey];
}
