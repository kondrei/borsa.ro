import { z } from 'zod';
import {
  ARTICLE_STATUS,
  ARTICLE_STATUSES,
  CONTENT_LOCALE,
  CONTENT_LOCALES,
  DEFAULT_CONTENT_LOCALE,
  SLUG_REDIRECT_ENTITY_TYPE,
  SLUG_REDIRECT_ENTITY_TYPES,
} from './enums.js';
import { EntityIdSchema } from './id-param.schema.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './pagination.schema.js';

export {
  ARTICLE_STATUS,
  ARTICLE_STATUSES,
  CONTENT_LOCALE,
  CONTENT_LOCALES,
  DEFAULT_CONTENT_LOCALE,
  SLUG_REDIRECT_ENTITY_TYPE,
  SLUG_REDIRECT_ENTITY_TYPES,
};

export const ContentLocaleSchema = z.enum(CONTENT_LOCALES);
export type ContentLocale = z.infer<typeof ContentLocaleSchema>;

export const ArticleStatusSchema = z.enum(ARTICLE_STATUSES);
export type ArticleStatus = z.infer<typeof ArticleStatusSchema>;

export const SlugRedirectEntityTypeSchema = z.enum(SLUG_REDIRECT_ENTITY_TYPES);
export type SlugRedirectEntityType = z.infer<typeof SlugRedirectEntityTypeSchema>;

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(160)
  .regex(SLUG_REGEX, 'Slug must contain lowercase alphanumeric words separated by hyphens')
  .meta({ example: 'cascada-cailor-borsa' });

export const SlugParamSchema = z.strictObject({
  slug: SlugSchema,
});
export type SlugParam = z.infer<typeof SlugParamSchema>;

export const ArticleLocaleQuerySchema = z.strictObject({
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
});
export type ArticleLocaleQuery = z.infer<typeof ArticleLocaleQuerySchema>;

// --- Categories ---

export const CreateCategoryRequestSchema = z
  .strictObject({
    slug: SlugSchema,
    nameRo: z.string().trim().min(2).max(120),
    nameEn: z.string().trim().min(2).max(120).nullable().optional(),
    nameIt: z.string().trim().min(2).max(120).nullable().optional(),
    descriptionRo: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.number().int().min(0).max(10000).default(0),
  })
  .meta({
    example: {
      slug: 'turism',
      nameRo: 'Turism',
      nameEn: 'Tourism',
      sortOrder: 0,
    },
  });
export type CreateCategoryRequest = z.infer<typeof CreateCategoryRequestSchema>;

export const UpdateCategoryRequestSchema = z
  .strictObject({
    slug: SlugSchema.optional(),
    nameRo: z.string().trim().min(2).max(120).optional(),
    nameEn: z.string().trim().min(2).max(120).nullable().optional(),
    nameIt: z.string().trim().min(2).max(120).nullable().optional(),
    descriptionRo: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.number().int().min(0).max(10000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update a category',
  })
  .meta({
    example: {
      nameRo: 'Turism și Drumeții',
    },
  });
export type UpdateCategoryRequest = z.infer<typeof UpdateCategoryRequestSchema>;

export const CategoryResponseSchema = z.strictObject({
  id: EntityIdSchema,
  slug: SlugSchema,
  nameRo: z.string(),
  nameEn: z.string().nullable(),
  nameIt: z.string().nullable(),
  descriptionRo: z.string().nullable(),
  sortOrder: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type CategoryResponse = z.infer<typeof CategoryResponseSchema>;

export const CategoryListResponseSchema = z.strictObject({
  items: z.array(CategoryResponseSchema),
});
export type CategoryListResponse = z.infer<typeof CategoryListResponseSchema>;

// --- Tags ---

export const CreateTagRequestSchema = z
  .strictObject({
    slug: SlugSchema,
    name: z.string().trim().min(2).max(80),
  })
  .meta({
    example: {
      slug: 'muntii-rodnei',
      name: 'Munții Rodnei',
    },
  });
export type CreateTagRequest = z.infer<typeof CreateTagRequestSchema>;

export const UpdateTagRequestSchema = z
  .strictObject({
    slug: SlugSchema.optional(),
    name: z.string().trim().min(2).max(80).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update a tag',
  })
  .meta({
    example: {
      name: 'Parcul Național Munții Rodnei',
    },
  });
export type UpdateTagRequest = z.infer<typeof UpdateTagRequestSchema>;

export const TagResponseSchema = z.strictObject({
  id: EntityIdSchema,
  slug: SlugSchema,
  name: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type TagResponse = z.infer<typeof TagResponseSchema>;

export const TagListResponseSchema = z.strictObject({
  items: z.array(TagResponseSchema),
});
export type TagListResponse = z.infer<typeof TagListResponseSchema>;

// --- Articles ---

export const ArticleTranslationInputSchema = z.strictObject({
  locale: ContentLocaleSchema,
  title: z.string().trim().min(3).max(200),
  excerpt: z.string().trim().max(600).nullable().optional(),
  body: z.string().trim().min(1).max(50000),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});
export type ArticleTranslationInput = z.infer<typeof ArticleTranslationInputSchema>;

export const ArticleTranslationResponseSchema = z.strictObject({
  id: EntityIdSchema,
  locale: ContentLocaleSchema,
  title: z.string(),
  excerpt: z.string().nullable(),
  body: z.string(),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ArticleTranslationResponse = z.infer<typeof ArticleTranslationResponseSchema>;

export const CreateArticleRequestSchema = z
  .strictObject({
    slug: SlugSchema,
    categoryId: EntityIdSchema.nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    tagIds: z.array(EntityIdSchema).max(20).default([]),
    translations: z.array(ArticleTranslationInputSchema).min(1).max(CONTENT_LOCALES.length),
  })
  .refine(
    (data) => {
      const locales = data.translations.map((item) => item.locale);
      return new Set(locales).size === locales.length;
    },
    { message: 'Duplicate translation locales are not allowed' },
  )
  .refine((data) => data.translations.some((item) => item.locale === DEFAULT_CONTENT_LOCALE), {
    message: 'A default Romanian ("ro") translation is required',
  })
  .meta({
    example: {
      slug: 'cascada-cailor-borsa',
      categoryId: null,
      coverMediaId: null,
      tagIds: [],
      translations: [
        {
          locale: 'ro',
          title: 'Cascada Cailor din Borșa',
          excerpt: 'Ghid scurt pentru vizitarea Cascadei Cailor.',
          body: 'Cascada Cailor este una dintre cele mai spectaculoase cascade din România.',
          seoTitle: 'Cascada Cailor din Borșa — Ghid complet',
          seoDescription: 'Descoperă traseul, programul și sfaturi utile pentru Cascada Cailor.',
        },
      ],
    },
  });
export type CreateArticleRequest = z.infer<typeof CreateArticleRequestSchema>;

export const UpdateArticleRequestSchema = z
  .strictObject({
    slug: SlugSchema.optional(),
    categoryId: EntityIdSchema.nullable().optional(),
    coverMediaId: EntityIdSchema.nullable().optional(),
    tagIds: z.array(EntityIdSchema).max(20).optional(),
    translations: z
      .array(ArticleTranslationInputSchema)
      .min(1)
      .max(CONTENT_LOCALES.length)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update an article',
  })
  .refine(
    (data) => {
      if (!data.translations) {
        return true;
      }
      const locales = data.translations.map((item) => item.locale);
      return new Set(locales).size === locales.length;
    },
    { message: 'Duplicate translation locales are not allowed' },
  )
  .meta({
    example: {
      translations: [
        {
          locale: 'ro',
          title: 'Cascada Cailor — Ghid actualizat',
          body: 'Conținut actualizat pentru articol.',
        },
      ],
    },
  });
export type UpdateArticleRequest = z.infer<typeof UpdateArticleRequestSchema>;

export const TransitionArticleStatusRequestSchema = z
  .strictObject({
    status: ArticleStatusSchema,
  })
  .meta({
    example: {
      status: 'published',
    },
  });
export type TransitionArticleStatusRequest = z.infer<typeof TransitionArticleStatusRequestSchema>;

export const ListArticlesQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  categorySlug: SlugSchema.optional(),
  tagSlug: SlugSchema.optional(),
});
export type ListArticlesQuery = z.infer<typeof ListArticlesQuerySchema>;

export const ManageListArticlesQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  locale: ContentLocaleSchema.default(DEFAULT_CONTENT_LOCALE),
  status: ArticleStatusSchema.optional(),
  categorySlug: SlugSchema.optional(),
  tagSlug: SlugSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type ManageListArticlesQuery = z.infer<typeof ManageListArticlesQuerySchema>;

export const ArticleResponseSchema = z.strictObject({
  id: EntityIdSchema,
  slug: SlugSchema,
  status: ArticleStatusSchema,
  authorId: EntityIdSchema,
  category: CategoryResponseSchema.nullable(),
  coverMediaId: EntityIdSchema.nullable(),
  tags: z.array(TagResponseSchema),
  requestedLocale: ContentLocaleSchema,
  resolvedLocale: ContentLocaleSchema,
  isFallbackLocale: z.boolean(),
  availableLocales: z.array(ContentLocaleSchema),
  translation: ArticleTranslationResponseSchema,
  publishedAt: z.iso.datetime().nullable(),
  archivedAt: z.iso.datetime().nullable(),
  version: z.number().int().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ArticleResponse = z.infer<typeof ArticleResponseSchema>;

export const ArticleRedirectResponseSchema = z.strictObject({
  kind: z.literal('redirect'),
  statusCode: z.literal(301),
  fromSlug: SlugSchema,
  toSlug: SlugSchema,
  location: z.string(),
});
export type ArticleRedirectResponse = z.infer<typeof ArticleRedirectResponseSchema>;

export const ArticleResolvedResponseSchema = z.strictObject({
  kind: z.literal('article'),
  article: ArticleResponseSchema,
});
export type ArticleResolvedResponse = z.infer<typeof ArticleResolvedResponseSchema>;

export const ArticleSlugResolutionResponseSchema = z.discriminatedUnion('kind', [
  ArticleResolvedResponseSchema,
  ArticleRedirectResponseSchema,
]);
export type ArticleSlugResolutionResponse = z.infer<typeof ArticleSlugResolutionResponseSchema>;
