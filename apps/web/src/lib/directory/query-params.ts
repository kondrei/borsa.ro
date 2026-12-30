import {
  BusinessTypeSchema,
  EntityIdParamSchema,
  QueryBooleanFlagSchema,
  type BusinessType,
  type ListBusinessesQuery,
} from '@borsa/shared';
import type { ContentLocale } from '@/lib/i18n';

export interface BoundingBox {
  readonly minLat: number;
  readonly maxLat: number;
  readonly minLng: number;
  readonly maxLng: number;
}

export interface DirectoryFilterState {
  readonly page: number;
  readonly businessType?: BusinessType | undefined;
  readonly placeId?: number | undefined;
  readonly isFeatured?: boolean | undefined;
  readonly isVerified?: boolean | undefined;
  readonly bbox?: BoundingBox | undefined;
}

export interface RawDirectorySearchParams {
  page?: string | string[] | undefined;
  businessType?: string | string[] | undefined;
  placeId?: string | string[] | undefined;
  isFeatured?: string | string[] | undefined;
  isVerified?: string | string[] | undefined;
  minLat?: string | string[] | undefined;
  maxLat?: string | string[] | undefined;
  minLng?: string | string[] | undefined;
  maxLng?: string | string[] | undefined;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseFiniteNumber(raw: string | undefined): number | undefined {
  if (!raw || raw.trim().length === 0) {
    return undefined;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function roundCoordinate(value: number): number {
  return Math.round(value * 100_000) / 100_000;
}

export function parseBoundingBox(params: {
  readonly minLat?: string | string[] | undefined;
  readonly maxLat?: string | string[] | undefined;
  readonly minLng?: string | string[] | undefined;
  readonly maxLng?: string | string[] | undefined;
}): BoundingBox | undefined {
  const minLat = parseFiniteNumber(firstParam(params.minLat));
  const maxLat = parseFiniteNumber(firstParam(params.maxLat));
  const minLng = parseFiniteNumber(firstParam(params.minLng));
  const maxLng = parseFiniteNumber(firstParam(params.maxLng));

  if (
    minLat === undefined ||
    maxLat === undefined ||
    minLng === undefined ||
    maxLng === undefined
  ) {
    return undefined;
  }

  if (
    minLat < -90 ||
    maxLat > 90 ||
    minLat > maxLat ||
    minLng < -180 ||
    maxLng > 180 ||
    minLng > maxLng
  ) {
    return undefined;
  }

  return {
    minLat: roundCoordinate(minLat),
    maxLat: roundCoordinate(maxLat),
    minLng: roundCoordinate(minLng),
    maxLng: roundCoordinate(maxLng),
  };
}

export function parseDirectoryFilterState(raw: RawDirectorySearchParams): DirectoryFilterState {
  const rawPage = firstParam(raw.page);
  const parsedPage = rawPage ? Number.parseInt(rawPage, 10) : 1;
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const parsedType = BusinessTypeSchema.safeParse(firstParam(raw.businessType));
  const businessType = parsedType.success ? parsedType.data : undefined;

  const parsedPlaceId = EntityIdParamSchema.safeParse(firstParam(raw.placeId));
  const placeId = parsedPlaceId.success ? parsedPlaceId.data : undefined;

  const parsedFeatured = QueryBooleanFlagSchema.safeParse(firstParam(raw.isFeatured));
  const isFeatured = parsedFeatured.success && parsedFeatured.data === 'true' ? true : undefined;

  const parsedVerified = QueryBooleanFlagSchema.safeParse(firstParam(raw.isVerified));
  const isVerified = parsedVerified.success && parsedVerified.data === 'true' ? true : undefined;

  const bbox = parseBoundingBox(raw);

  return {
    page,
    businessType,
    placeId,
    isFeatured,
    isVerified,
    bbox,
  };
}

export function toListBusinessesQuery(
  locale: ContentLocale,
  state: DirectoryFilterState,
  limit: number = 12,
): Partial<ListBusinessesQuery> {
  return {
    page: state.page,
    limit,
    locale,
    ...(state.businessType !== undefined ? { businessType: state.businessType } : {}),
    ...(state.placeId !== undefined ? { placeId: state.placeId } : {}),
    ...(state.isFeatured === true ? { isFeatured: 'true' as const } : {}),
    ...(state.isVerified === true ? { isVerified: 'true' as const } : {}),
    ...(state.bbox
      ? {
          minLat: state.bbox.minLat,
          maxLat: state.bbox.maxLat,
          minLng: state.bbox.minLng,
          maxLng: state.bbox.maxLng,
        }
      : {}),
  };
}

export function buildDirectoryQueryRecord(
  state: DirectoryFilterState,
  includePage: boolean = false,
): Record<string, string | undefined> {
  return {
    ...(includePage && state.page > 1 ? { page: String(state.page) } : {}),
    ...(state.businessType !== undefined ? { businessType: state.businessType } : {}),
    ...(state.placeId !== undefined ? { placeId: String(state.placeId) } : {}),
    ...(state.isFeatured === true ? { isFeatured: 'true' } : {}),
    ...(state.isVerified === true ? { isVerified: 'true' } : {}),
    ...(state.bbox
      ? {
          minLat: String(roundCoordinate(state.bbox.minLat)),
          maxLat: String(roundCoordinate(state.bbox.maxLat)),
          minLng: String(roundCoordinate(state.bbox.minLng)),
          maxLng: String(roundCoordinate(state.bbox.maxLng)),
        }
      : {}),
  };
}

export function buildDirectoryHref(locale: ContentLocale, state: DirectoryFilterState): string {
  const params = new URLSearchParams();
  const record = buildDirectoryQueryRecord(state, true);
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined) {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return qs.length > 0 ? `/${locale}/firme?${qs}` : `/${locale}/firme`;
}
