import {
  ArticleResponseSchema,
  BusinessListingResponseSchema,
  CategoryListResponseSchema,
  CategoryResponseSchema,
  DeleteDirectoryResourceResponseSchema,
  DeleteEventResponseSchema,
  EntityIdSchema,
  EventResponseSchema,
  PlaceResponseSchema,
  TagListResponseSchema,
  TagResponseSchema,
  type ArticleResponse,
  type BusinessListingResponse,
  type CategoryListResponse,
  type CategoryResponse,
  type ContentLocale,
  type CreateArticleRequest,
  type CreateBusinessListingRequest,
  type CreateCategoryRequest,
  type CreateEventRequest,
  type CreatePlaceRequest,
  type CreateTagRequest,
  type DeleteDirectoryResourceResponse,
  type DeleteEventResponse,
  type EventResponse,
  type ManageListArticlesQuery,
  type ManageListBusinessesQuery,
  type ManageListEventsQuery,
  type ManageListPlacesQuery,
  type ModerateBusinessListingRequest,
  type PaginatedResult,
  type PlaceResponse,
  type TagListResponse,
  type TagResponse,
  type TransitionArticleStatusRequest,
  type TransitionBusinessStatusRequest,
  type TransitionEventStatusRequest,
  type UpdateArticleRequest,
  type UpdateBusinessListingRequest,
  type UpdateCategoryRequest,
  type UpdateEventRequest,
  type UpdatePlaceRequest,
  type UpdateTagRequest,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch } from './client';

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const PaginatedManageBusinessesResponseSchema = z.strictObject({
  items: z.array(BusinessListingResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedManagePlacesResponseSchema = z.strictObject({
  items: z.array(PlaceResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedManageArticlesResponseSchema = z.strictObject({
  items: z.array(ArticleResponseSchema),
  meta: PaginationMetaSchema,
});

export const PaginatedManageEventsResponseSchema = z.strictObject({
  items: z.array(EventResponseSchema),
  meta: PaginationMetaSchema,
});

export const DeleteContentResourceResponseSchema = z.strictObject({
  deleted: z.literal(true),
  id: EntityIdSchema,
});
export type DeleteContentResourceResponse = z.infer<typeof DeleteContentResourceResponseSchema>;

// --- Businesses ---

export async function listManageBusinesses(
  query: Partial<ManageListBusinessesQuery>,
): Promise<PaginatedResult<BusinessListingResponse>> {
  const result = await apiFetch<PaginatedResult<BusinessListingResponse>>(
    '/api/manage/businesses',
    {
      method: 'GET',
      baseUrl: '',
      query: {
        page: query.page,
        limit: query.limit,
        locale: query.locale,
        status: query.status,
        businessType: query.businessType,
        placeId: query.placeId,
        isFeatured: query.isFeatured,
        isVerified: query.isVerified,
        search: query.search,
      },
      cache: 'no-store',
      schema: PaginatedManageBusinessesResponseSchema,
    },
  );
  return result.data;
}

export async function getManageBusinessById(
  id: number,
  locale: ContentLocale,
): Promise<BusinessListingResponse> {
  const result = await apiFetch<BusinessListingResponse>(`/api/manage/businesses/${id}`, {
    method: 'GET',
    baseUrl: '',
    query: { locale },
    cache: 'no-store',
    schema: BusinessListingResponseSchema,
  });
  return result.data;
}

export async function createManageBusiness(
  payload: CreateBusinessListingRequest,
): Promise<BusinessListingResponse> {
  const result = await apiFetch<BusinessListingResponse>('/api/manage/businesses', {
    method: 'POST',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: BusinessListingResponseSchema,
  });
  return result.data;
}

export async function updateManageBusiness(
  id: number,
  payload: UpdateBusinessListingRequest,
): Promise<BusinessListingResponse> {
  const result = await apiFetch<BusinessListingResponse>(`/api/manage/businesses/${id}`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: BusinessListingResponseSchema,
  });
  return result.data;
}

export async function transitionManageBusinessStatus(
  id: number,
  payload: TransitionBusinessStatusRequest,
): Promise<BusinessListingResponse> {
  const result = await apiFetch<BusinessListingResponse>(`/api/manage/businesses/${id}/status`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: BusinessListingResponseSchema,
  });
  return result.data;
}

export async function moderateManageBusiness(
  id: number,
  payload: ModerateBusinessListingRequest,
): Promise<BusinessListingResponse> {
  const result = await apiFetch<BusinessListingResponse>(
    `/api/manage/businesses/${id}/moderation`,
    {
      method: 'PATCH',
      baseUrl: '',
      body: payload,
      cache: 'no-store',
      schema: BusinessListingResponseSchema,
    },
  );
  return result.data;
}

export async function deleteManageBusiness(id: number): Promise<DeleteDirectoryResourceResponse> {
  const result = await apiFetch<DeleteDirectoryResourceResponse>(`/api/manage/businesses/${id}`, {
    method: 'DELETE',
    baseUrl: '',
    cache: 'no-store',
    schema: DeleteDirectoryResourceResponseSchema,
  });
  return result.data;
}

// --- Places ---

export async function listManagePlaces(
  query: Partial<ManageListPlacesQuery>,
): Promise<PaginatedResult<PlaceResponse>> {
  const result = await apiFetch<PaginatedResult<PlaceResponse>>('/api/manage/places', {
    method: 'GET',
    baseUrl: '',
    query: {
      page: query.page,
      limit: query.limit,
      locale: query.locale,
      category: query.category,
      isPublished: query.isPublished,
      search: query.search,
    },
    cache: 'no-store',
    schema: PaginatedManagePlacesResponseSchema,
  });
  return result.data;
}

export async function getManagePlaceById(
  id: number,
  locale: ContentLocale,
): Promise<PlaceResponse> {
  const result = await apiFetch<PlaceResponse>(`/api/manage/places/${id}`, {
    method: 'GET',
    baseUrl: '',
    query: { locale },
    cache: 'no-store',
    schema: PlaceResponseSchema,
  });
  return result.data;
}

export async function createManagePlace(payload: CreatePlaceRequest): Promise<PlaceResponse> {
  const result = await apiFetch<PlaceResponse>('/api/manage/places', {
    method: 'POST',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: PlaceResponseSchema,
  });
  return result.data;
}

export async function updateManagePlace(
  id: number,
  payload: UpdatePlaceRequest,
): Promise<PlaceResponse> {
  const result = await apiFetch<PlaceResponse>(`/api/manage/places/${id}`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: PlaceResponseSchema,
  });
  return result.data;
}

export async function deleteManagePlace(id: number): Promise<DeleteDirectoryResourceResponse> {
  const result = await apiFetch<DeleteDirectoryResourceResponse>(`/api/manage/places/${id}`, {
    method: 'DELETE',
    baseUrl: '',
    cache: 'no-store',
    schema: DeleteDirectoryResourceResponseSchema,
  });
  return result.data;
}

// --- Articles ---

export async function listManageArticles(
  query: Partial<ManageListArticlesQuery>,
): Promise<PaginatedResult<ArticleResponse>> {
  const result = await apiFetch<PaginatedResult<ArticleResponse>>('/api/manage/articles', {
    method: 'GET',
    baseUrl: '',
    query: {
      page: query.page,
      limit: query.limit,
      locale: query.locale,
      status: query.status,
      categorySlug: query.categorySlug,
      tagSlug: query.tagSlug,
      search: query.search,
    },
    cache: 'no-store',
    schema: PaginatedManageArticlesResponseSchema,
  });
  return result.data;
}

export async function getManageArticleById(
  id: number,
  locale: ContentLocale,
): Promise<ArticleResponse> {
  const result = await apiFetch<ArticleResponse>(`/api/manage/articles/${id}`, {
    method: 'GET',
    baseUrl: '',
    query: { locale },
    cache: 'no-store',
    schema: ArticleResponseSchema,
  });
  return result.data;
}

export async function createManageArticle(payload: CreateArticleRequest): Promise<ArticleResponse> {
  const result = await apiFetch<ArticleResponse>('/api/manage/articles', {
    method: 'POST',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: ArticleResponseSchema,
  });
  return result.data;
}

export async function updateManageArticle(
  id: number,
  payload: UpdateArticleRequest,
): Promise<ArticleResponse> {
  const result = await apiFetch<ArticleResponse>(`/api/manage/articles/${id}`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: ArticleResponseSchema,
  });
  return result.data;
}

export async function transitionManageArticleStatus(
  id: number,
  payload: TransitionArticleStatusRequest,
): Promise<ArticleResponse> {
  const result = await apiFetch<ArticleResponse>(`/api/manage/articles/${id}/status`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: ArticleResponseSchema,
  });
  return result.data;
}

export async function deleteManageArticle(id: number): Promise<DeleteContentResourceResponse> {
  const result = await apiFetch<DeleteContentResourceResponse>(`/api/manage/articles/${id}`, {
    method: 'DELETE',
    baseUrl: '',
    cache: 'no-store',
    schema: DeleteContentResourceResponseSchema,
  });
  return result.data;
}

// --- Categories & Tags ---

export async function listManageCategories(): Promise<CategoryListResponse> {
  const result = await apiFetch<CategoryListResponse>('/api/manage/categories', {
    method: 'GET',
    baseUrl: '',
    cache: 'no-store',
    schema: CategoryListResponseSchema,
  });
  return result.data;
}

export async function createManageCategory(
  payload: CreateCategoryRequest,
): Promise<CategoryResponse> {
  const result = await apiFetch<CategoryResponse>('/api/manage/categories', {
    method: 'POST',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: CategoryResponseSchema,
  });
  return result.data;
}

export async function updateManageCategory(
  id: number,
  payload: UpdateCategoryRequest,
): Promise<CategoryResponse> {
  const result = await apiFetch<CategoryResponse>(`/api/manage/categories/${id}`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: CategoryResponseSchema,
  });
  return result.data;
}

export async function deleteManageCategory(id: number): Promise<DeleteContentResourceResponse> {
  const result = await apiFetch<DeleteContentResourceResponse>(`/api/manage/categories/${id}`, {
    method: 'DELETE',
    baseUrl: '',
    cache: 'no-store',
    schema: DeleteContentResourceResponseSchema,
  });
  return result.data;
}

export async function listManageTags(): Promise<TagListResponse> {
  const result = await apiFetch<TagListResponse>('/api/manage/tags', {
    method: 'GET',
    baseUrl: '',
    cache: 'no-store',
    schema: TagListResponseSchema,
  });
  return result.data;
}

export async function createManageTag(payload: CreateTagRequest): Promise<TagResponse> {
  const result = await apiFetch<TagResponse>('/api/manage/tags', {
    method: 'POST',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: TagResponseSchema,
  });
  return result.data;
}

export async function updateManageTag(id: number, payload: UpdateTagRequest): Promise<TagResponse> {
  const result = await apiFetch<TagResponse>(`/api/manage/tags/${id}`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: TagResponseSchema,
  });
  return result.data;
}

export async function deleteManageTag(id: number): Promise<DeleteContentResourceResponse> {
  const result = await apiFetch<DeleteContentResourceResponse>(`/api/manage/tags/${id}`, {
    method: 'DELETE',
    baseUrl: '',
    cache: 'no-store',
    schema: DeleteContentResourceResponseSchema,
  });
  return result.data;
}

// --- Events ---

export async function listManageEvents(
  query: Partial<ManageListEventsQuery>,
): Promise<PaginatedResult<EventResponse>> {
  const result = await apiFetch<PaginatedResult<EventResponse>>('/api/manage/events', {
    method: 'GET',
    baseUrl: '',
    query: {
      page: query.page,
      limit: query.limit,
      locale: query.locale,
      category: query.category,
      status: query.status,
      placeId: query.placeId,
      isFeatured: query.isFeatured,
      from: query.from,
      to: query.to,
      search: query.search,
    },
    cache: 'no-store',
    schema: PaginatedManageEventsResponseSchema,
  });
  return result.data;
}

export async function getManageEventById(
  id: number,
  locale: ContentLocale,
): Promise<EventResponse> {
  const result = await apiFetch<EventResponse>(`/api/manage/events/${id}`, {
    method: 'GET',
    baseUrl: '',
    query: { locale },
    cache: 'no-store',
    schema: EventResponseSchema,
  });
  return result.data;
}

export async function createManageEvent(payload: CreateEventRequest): Promise<EventResponse> {
  const result = await apiFetch<EventResponse>('/api/manage/events', {
    method: 'POST',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: EventResponseSchema,
  });
  return result.data;
}

export async function updateManageEvent(
  id: number,
  payload: UpdateEventRequest,
): Promise<EventResponse> {
  const result = await apiFetch<EventResponse>(`/api/manage/events/${id}`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: EventResponseSchema,
  });
  return result.data;
}

export async function transitionManageEventStatus(
  id: number,
  payload: TransitionEventStatusRequest,
): Promise<EventResponse> {
  const result = await apiFetch<EventResponse>(`/api/manage/events/${id}/status`, {
    method: 'PATCH',
    baseUrl: '',
    body: payload,
    cache: 'no-store',
    schema: EventResponseSchema,
  });
  return result.data;
}

export async function deleteManageEvent(id: number): Promise<DeleteEventResponse> {
  const result = await apiFetch<DeleteEventResponse>(`/api/manage/events/${id}`, {
    method: 'DELETE',
    baseUrl: '',
    cache: 'no-store',
    schema: DeleteEventResponseSchema,
  });
  return result.data;
}
