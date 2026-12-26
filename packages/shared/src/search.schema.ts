import { z } from 'zod';
import { ContentLocaleSchema, DEFAULT_CONTENT_LOCALE } from './content.schema.js';
import { SEARCH_ENTITY_TYPE, SEARCH_ENTITY_TYPES } from './enums.js';
import { EntityIdSchema } from './id-param.schema.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './pagination.schema.js';

export { SEARCH_ENTITY_TYPE, SEARCH_ENTITY_TYPES };

export const SearchEntityTypeSchema = z.enum(SEARCH_ENTITY_TYPES);
export type SearchEntityType = z.infer<typeof SearchEntityTypeSchema>;

const SearchTypesQueryParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(
    (raw) => {
      const parts = raw
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
      if (parts.length === 0) {
        return false;
      }
      return parts.every((part) => (SEARCH_ENTITY_TYPES as readonly string[]).includes(part));
    },
    `types must be a comma-separated list of: ${SEARCH_ENTITY_TYPES.join(', ')}`,
  );

export const SearchQuerySchema = z.strictObject({
  q: z.string().trim().min(2).max(120),
  types: SearchTypesQueryParamSchema.optional(),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
export type SearchQuery = z.infer<typeof SearchQuerySchema>;

export const SearchResultItemSchema = z.strictObject({
  type: SearchEntityTypeSchema,
  id: EntityIdSchema,
  slug: z.string(),
  title: z.string(),
  snippet: z.string().nullable(),
  locale: ContentLocaleSchema,
  rank: z.number(),
  publishedAt: z.iso.datetime().nullable(),
  startsAt: z.iso.datetime().nullable(),
  category: z.string().nullable(),
});
export type SearchResultItem = z.infer<typeof SearchResultItemSchema>;

export const SearchPaginationMetaSchema = z.strictObject({
  page: z.number().int().min(1),
  limit: z.number().int().min(1).max(MAX_PAGE_LIMIT),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const SearchResponseSchema = z.strictObject({
  query: z.string(),
  locale: ContentLocaleSchema,
  items: z.array(SearchResultItemSchema),
  meta: SearchPaginationMetaSchema,
});
export type SearchResponse = z.infer<typeof SearchResponseSchema>;
