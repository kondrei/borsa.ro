import {
  EventLocaleQuerySchema,
  EventResponseSchema,
  ListEventsQuerySchema,
  SlugParamSchema,
  ThisWeekendEventsQuerySchema,
  type ContentLocale,
  type EventResponse,
  type ListEventsQuery,
  type PaginatedResult,
  type ThisWeekendEventsQuery,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

export const EVENTS_REVALIDATE_SECONDS = 120;

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

const PaginatedEventsResponseSchema = z.strictObject({
  items: z.array(EventResponseSchema),
  meta: PaginationMetaSchema,
});

export interface EventsFetchOptions {
  baseUrl?: string | undefined;
  timeoutMs?: number | undefined;
  requestId?: string | undefined;
  noStore?: boolean | undefined;
}

export type EventLookupResult =
  | {
      status: 'found';
      event: EventResponse;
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

export async function listPublishedEvents(
  query: Partial<ListEventsQuery> = {},
  options: EventsFetchOptions = {},
): Promise<PaginatedResult<EventResponse> | null> {
  const parsed = ListEventsQuerySchema.safeParse(query);
  if (!parsed.success) {
    return null;
  }

  const requestId = options.requestId ?? generateRequestId();
  const validated = parsed.data;

  try {
    const result = await apiFetch<PaginatedResult<EventResponse>>('/api/v1/events', {
      method: 'GET',
      query: {
        page: validated.page,
        limit: validated.limit,
        locale: validated.locale,
        category: validated.category,
        status: validated.status,
        placeId: validated.placeId,
        isFeatured: validated.isFeatured,
        from: validated.from,
        to: validated.to,
      },
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 6000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: EVENTS_REVALIDATE_SECONDS, tags: ['events'] },
      schema: PaginatedEventsResponseSchema,
    });

    return result.data;
  } catch {
    return null;
  }
}

export async function listThisWeekendEvents(
  query: Partial<ThisWeekendEventsQuery> = {},
  options: EventsFetchOptions = {},
): Promise<PaginatedResult<EventResponse> | null> {
  const parsed = ThisWeekendEventsQuerySchema.safeParse(query);
  if (!parsed.success) {
    return null;
  }

  const requestId = options.requestId ?? generateRequestId();
  const validated = parsed.data;

  try {
    const result = await apiFetch<PaginatedResult<EventResponse>>('/api/v1/events/this-weekend', {
      method: 'GET',
      query: {
        page: validated.page,
        limit: validated.limit,
        locale: validated.locale,
        category: validated.category,
        referenceAt: validated.referenceAt,
      },
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 6000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: EVENTS_REVALIDATE_SECONDS, tags: ['events', 'events:weekend'] },
      schema: PaginatedEventsResponseSchema,
    });

    return result.data;
  } catch {
    return null;
  }
}

export async function getPublishedEventBySlug(
  slug: string,
  locale: ContentLocale,
  options: EventsFetchOptions = {},
): Promise<EventLookupResult> {
  const requestId = options.requestId ?? generateRequestId();
  const parsedSlug = SlugParamSchema.safeParse({ slug });
  if (!parsedSlug.success) {
    return { status: 'not_found', requestId };
  }

  const parsedLocale = EventLocaleQuerySchema.parse({ locale });

  try {
    const result = await apiFetch<EventResponse>(
      `/api/v1/events/by-slug/${encodeURIComponent(parsedSlug.data.slug)}`,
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
              revalidate: EVENTS_REVALIDATE_SECONDS,
              tags: ['events', `event:${parsedSlug.data.slug}`],
            },
        schema: EventResponseSchema,
      },
    );

    return {
      status: 'found',
      event: result.data,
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

    const detail = error instanceof Error ? error.message : 'Unable to fetch event';
    return {
      status: 'error',
      error: null,
      detail,
      requestId,
    };
  }
}
