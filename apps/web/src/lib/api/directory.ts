import {
  BusinessClaimResponseSchema,
  BusinessListingResponseSchema,
  CreateBusinessClaimRequestSchema,
  DirectoryLocaleQuerySchema,
  ListBusinessesQuerySchema,
  ListPlacesQuerySchema,
  PlaceResponseSchema,
  SlugParamSchema,
  type BusinessClaimResponse,
  type BusinessListingResponse,
  type ContentLocale,
  type CreateBusinessClaimRequest,
  type ListBusinessesQuery,
  type ListPlacesQuery,
  type PaginatedResult,
  type PlaceResponse,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

export const DIRECTORY_REVALIDATE_SECONDS = 180;
export const PLACES_REVALIDATE_SECONDS = 600;

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

const PaginatedBusinessesResponseSchema = z.strictObject({
  items: z.array(BusinessListingResponseSchema),
  meta: PaginationMetaSchema,
});

const PaginatedPlacesResponseSchema = z.strictObject({
  items: z.array(PlaceResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedBusinessClaimsResponseSchema = z.strictObject({
  items: z.array(BusinessClaimResponseSchema),
  meta: PaginationMetaSchema,
});

export interface DirectoryFetchOptions {
  baseUrl?: string | undefined;
  timeoutMs?: number | undefined;
  requestId?: string | undefined;
  noStore?: boolean | undefined;
}

export type BusinessLookupResult =
  | {
      status: 'found';
      business: BusinessListingResponse;
      requestId: string;
    }
  | {
      status: 'not_found';
      requestId: string;
    }
  | {
      status: 'error';
      error: ApiProblemError | null;
      detail: string;
      requestId: string;
    };

export async function listPublishedBusinesses(
  query: Partial<ListBusinessesQuery> = {},
  options: DirectoryFetchOptions = {},
): Promise<PaginatedResult<BusinessListingResponse> | null> {
  const parsed = ListBusinessesQuerySchema.safeParse(query);
  if (!parsed.success) {
    return null;
  }

  const requestId = options.requestId ?? generateRequestId();
  const validated = parsed.data;

  try {
    const result = await apiFetch<PaginatedResult<BusinessListingResponse>>('/api/v1/businesses', {
      method: 'GET',
      query: {
        page: validated.page,
        limit: validated.limit,
        locale: validated.locale,
        businessType: validated.businessType,
        placeId: validated.placeId,
        isFeatured: validated.isFeatured,
        isVerified: validated.isVerified,
        minLat: validated.minLat,
        maxLat: validated.maxLat,
        minLng: validated.minLng,
        maxLng: validated.maxLng,
      },
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 6000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: DIRECTORY_REVALIDATE_SECONDS, tags: ['businesses'] },
      schema: PaginatedBusinessesResponseSchema,
    });

    return result.data;
  } catch {
    return null;
  }
}

export async function getPublishedBusinessBySlug(
  slug: string,
  locale: ContentLocale,
  options: DirectoryFetchOptions = {},
): Promise<BusinessLookupResult> {
  const requestId = options.requestId ?? generateRequestId();
  const parsedSlug = SlugParamSchema.safeParse({ slug });
  if (!parsedSlug.success) {
    return { status: 'not_found', requestId };
  }

  const parsedLocale = DirectoryLocaleQuerySchema.parse({ locale });

  try {
    const result = await apiFetch<BusinessListingResponse>(
      `/api/v1/businesses/by-slug/${encodeURIComponent(parsedSlug.data.slug)}`,
      {
        method: 'GET',
        query: { locale: parsedLocale.locale },
        baseUrl: options.baseUrl,
        timeoutMs: options.timeoutMs ?? 6000,
        requestId,
        cache: options.noStore ? 'no-store' : undefined,
        next: options.noStore
          ? undefined
          : {
              revalidate: DIRECTORY_REVALIDATE_SECONDS,
              tags: ['businesses', `business:${parsedSlug.data.slug}`],
            },
        schema: BusinessListingResponseSchema,
      },
    );

    return {
      status: 'found',
      business: result.data,
      requestId: result.requestId,
    };
  } catch (error: unknown) {
    if (error instanceof ApiProblemError) {
      if (error.status === 404) {
        return { status: 'not_found', requestId: error.requestId };
      }
      return {
        status: 'error',
        error,
        detail: error.detail,
        requestId: error.requestId,
      };
    }

    const detail = error instanceof Error ? error.message : 'Unable to fetch business listing';
    return {
      status: 'error',
      error: null,
      detail,
      requestId,
    };
  }
}

export async function listPublishedPlaces(
  query: Partial<ListPlacesQuery> = {},
  options: DirectoryFetchOptions = {},
): Promise<PaginatedResult<PlaceResponse> | null> {
  const parsed = ListPlacesQuerySchema.safeParse(query);
  if (!parsed.success) {
    return null;
  }

  const requestId = options.requestId ?? generateRequestId();
  const validated = parsed.data;

  try {
    const result = await apiFetch<PaginatedResult<PlaceResponse>>('/api/v1/places', {
      method: 'GET',
      query: {
        page: validated.page,
        limit: validated.limit,
        locale: validated.locale,
        category: validated.category,
        minLat: validated.minLat,
        maxLat: validated.maxLat,
        minLng: validated.minLng,
        maxLng: validated.maxLng,
      },
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 5000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: PLACES_REVALIDATE_SECONDS, tags: ['places'] },
      schema: PaginatedPlacesResponseSchema,
    });

    return result.data;
  } catch {
    return null;
  }
}

// --- Client-side BFF helpers for Business Claim Requests ---

export async function fetchMyBusinessClaims(
  page: number = 1,
  limit: number = 50,
): Promise<PaginatedResult<BusinessClaimResponse>> {
  const result = await apiFetch<PaginatedResult<BusinessClaimResponse>>(
    '/api/directory/claims/mine',
    {
      method: 'GET',
      baseUrl: '',
      query: { page, limit },
      cache: 'no-store',
      schema: PaginatedBusinessClaimsResponseSchema,
    },
  );
  return result.data;
}

export async function submitBusinessClaim(
  payload: CreateBusinessClaimRequest,
): Promise<BusinessClaimResponse> {
  const validated = CreateBusinessClaimRequestSchema.parse(payload);
  const result = await apiFetch<BusinessClaimResponse>('/api/directory/claims', {
    method: 'POST',
    baseUrl: '',
    body: validated,
    cache: 'no-store',
    schema: BusinessClaimResponseSchema,
  });
  return result.data;
}

export async function withdrawBusinessClaim(claimId: number): Promise<BusinessClaimResponse> {
  const result = await apiFetch<BusinessClaimResponse>(
    `/api/directory/claims/${encodeURIComponent(String(claimId))}/withdraw`,
    {
      method: 'PATCH',
      baseUrl: '',
      cache: 'no-store',
      schema: BusinessClaimResponseSchema,
    },
  );
  return result.data;
}
