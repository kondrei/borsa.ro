import {
  SearchQuerySchema,
  SearchResponseSchema,
  type SearchQuery,
  type SearchResponse,
} from '@borsa/shared';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

export interface SearchFetchOptions {
  readonly baseUrl?: string | undefined;
  readonly timeoutMs?: number | undefined;
  readonly requestId?: string | undefined;
}

export type SearchFetchResult =
  | {
      readonly ok: true;
      readonly data: SearchResponse;
      readonly requestId: string;
    }
  | {
      readonly ok: false;
      readonly error: ApiProblemError | null;
      readonly detail: string;
      readonly requestId: string;
    };

export async function searchPortalContent(
  query: Partial<SearchQuery> & { readonly q: string },
  options: SearchFetchOptions = {},
): Promise<SearchFetchResult> {
  const requestId = options.requestId ?? generateRequestId();
  const parsed = SearchQuerySchema.safeParse(query);
  if (!parsed.success) {
    return {
      ok: false,
      error: null,
      detail: 'Search query must be between 2 and 120 characters.',
      requestId,
    };
  }

  const validated = parsed.data;

  try {
    const result = await apiFetch<SearchResponse>('/api/v1/search', {
      method: 'GET',
      query: {
        q: validated.q,
        locale: validated.locale,
        types: validated.types,
        page: validated.page,
        limit: validated.limit,
      },
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 6000,
      requestId,
      cache: 'no-store',
      schema: SearchResponseSchema,
    });

    return {
      ok: true,
      data: result.data,
      requestId: result.requestId,
    };
  } catch (error: unknown) {
    if (error instanceof ApiProblemError) {
      return {
        ok: false,
        error,
        detail: error.detail,
        requestId: error.requestId,
      };
    }

    const detail = error instanceof Error ? error.message : 'Unable to execute search';
    return {
      ok: false,
      error: null,
      detail,
      requestId,
    };
  }
}
