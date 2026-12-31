import {
  BusinessListingResponseSchema,
  IdParamSchema,
  UpdateBusinessListingRequestSchema,
  type BusinessListingResponse,
  type ContentLocale,
  type UpdateBusinessListingRequest,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch } from './client';

function resolveBffOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
}

export const OwnerListingsListResponseSchema = z.strictObject({
  items: z.array(BusinessListingResponseSchema),
});

export type OwnerListingsListResponse = z.infer<typeof OwnerListingsListResponseSchema>;

export async function fetchOwnerListings(
  locale: ContentLocale,
): Promise<OwnerListingsListResponse> {
  const result = await apiFetch<OwnerListingsListResponse>('/api/owner/listings', {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    query: { locale },
    schema: OwnerListingsListResponseSchema,
  });
  return result.data;
}

export async function fetchOwnerListingById(
  id: number,
  locale: ContentLocale,
): Promise<BusinessListingResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const result = await apiFetch<BusinessListingResponse>(`/api/owner/listings/${parsedId.id}`, {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    query: { locale },
    schema: BusinessListingResponseSchema,
  });
  return result.data;
}

export async function updateOwnerListing(
  id: number,
  payload: UpdateBusinessListingRequest,
): Promise<BusinessListingResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const validated = UpdateBusinessListingRequestSchema.parse(payload);
  const result = await apiFetch<BusinessListingResponse>(`/api/owner/listings/${parsedId.id}`, {
    method: 'PATCH',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: BusinessListingResponseSchema,
  });
  return result.data;
}
