import {
  ArticleLocaleQuerySchema,
  ArticleResponseSchema,
  ArticleSlugResolutionResponseSchema,
  CategoryListResponseSchema,
  ListArticlesQuerySchema,
  SlugParamSchema,
  TagListResponseSchema,
  type ArticleResponse,
  type ArticleSlugResolutionResponse,
  type CategoryResponse,
  type ContentLocale,
  type ListArticlesQuery,
  type PaginatedResult,
  type TagResponse,
} from '@borsa/shared';
import { z } from 'zod';
import { apiFetch, generateRequestId } from './client';
import { ApiProblemError } from './errors';

export const ARTICLES_REVALIDATE_SECONDS = 300;
export const TAXONOMY_REVALIDATE_SECONDS = 600;

const PaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

const PaginatedArticlesResponseSchema = z.strictObject({
  items: z.array(ArticleResponseSchema),
  meta: PaginationMetaSchema,
});

export interface ContentFetchOptions {
  baseUrl?: string | undefined;
  timeoutMs?: number | undefined;
  requestId?: string | undefined;
  noStore?: boolean | undefined;
}

export type ArticleLookupResult =
  | {
      status: 'found';
      article: ArticleResponse;
      requestId: string;
    }
  | {
      status: 'redirect';
      fromSlug: string;
      toSlug: string;
      location: string;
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

export async function listPublishedArticles(
  query: Partial<ListArticlesQuery> = {},
  options: ContentFetchOptions = {},
): Promise<PaginatedResult<ArticleResponse> | null> {
  const parsed = ListArticlesQuerySchema.safeParse(query);
  if (!parsed.success) {
    return null;
  }

  const requestId = options.requestId ?? generateRequestId();
  const validated = parsed.data;

  try {
    const result = await apiFetch<PaginatedResult<ArticleResponse>>('/api/v1/articles', {
      method: 'GET',
      query: {
        page: validated.page,
        limit: validated.limit,
        locale: validated.locale,
        categorySlug: validated.categorySlug,
        tagSlug: validated.tagSlug,
      },
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 6000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: ARTICLES_REVALIDATE_SECONDS, tags: ['articles'] },
      schema: PaginatedArticlesResponseSchema,
    });

    return result.data;
  } catch {
    return null;
  }
}

export async function resolveArticleBySlug(
  slug: string,
  locale: ContentLocale,
  options: ContentFetchOptions = {},
): Promise<ArticleLookupResult> {
  const requestId = options.requestId ?? generateRequestId();
  const parsedSlug = SlugParamSchema.safeParse({ slug });
  if (!parsedSlug.success) {
    return { status: 'not_found', requestId };
  }

  const parsedLocale = ArticleLocaleQuerySchema.parse({ locale });

  try {
    const result = await apiFetch<ArticleSlugResolutionResponse>(
      `/api/v1/articles/by-slug/${encodeURIComponent(parsedSlug.data.slug)}`,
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
              revalidate: ARTICLES_REVALIDATE_SECONDS,
              tags: ['articles', `article:${parsedSlug.data.slug}`],
            },
        schema: ArticleSlugResolutionResponseSchema,
      },
    );

    if (result.data.kind === 'redirect') {
      return {
        status: 'redirect',
        fromSlug: result.data.fromSlug,
        toSlug: result.data.toSlug,
        location: result.data.location,
        requestId: result.requestId,
      };
    }

    return {
      status: 'found',
      article: result.data.article,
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

    const detail = error instanceof Error ? error.message : 'Unable to fetch article';
    return {
      status: 'error',
      error: null,
      detail,
      requestId,
    };
  }
}

export async function listCategories(
  options: ContentFetchOptions = {},
): Promise<readonly CategoryResponse[]> {
  const requestId = options.requestId ?? generateRequestId();

  try {
    const result = await apiFetch<{ items: CategoryResponse[] }>('/api/v1/categories', {
      method: 'GET',
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 5000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: TAXONOMY_REVALIDATE_SECONDS, tags: ['categories'] },
      schema: CategoryListResponseSchema,
    });

    return result.data.items;
  } catch {
    return [];
  }
}

export async function listTags(options: ContentFetchOptions = {}): Promise<readonly TagResponse[]> {
  const requestId = options.requestId ?? generateRequestId();

  try {
    const result = await apiFetch<{ items: TagResponse[] }>('/api/v1/tags', {
      method: 'GET',
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs ?? 5000,
      requestId,
      cache: options.noStore ? 'no-store' : undefined,
      next: options.noStore
        ? undefined
        : { revalidate: TAXONOMY_REVALIDATE_SECONDS, tags: ['tags'] },
      schema: TagListResponseSchema,
    });

    return result.data.items;
  } catch {
    return [];
  }
}
