import {
  DEFAULT_CONTENT_LOCALE,
  type ArticleRedirectResponse,
  type ArticleResponse,
  type ArticleTranslationResponse,
  type CategoryResponse,
  type ContentLocale,
  type TagResponse,
} from '@borsa/shared';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import type { ArticleTranslationEntity } from './entities/article-translation.entity.js';
import type { ArticleEntity } from './entities/article.entity.js';
import type { CategoryEntity } from './entities/category.entity.js';
import type { SlugRedirectEntity } from './entities/slug-redirect.entity.js';
import type { TagEntity } from './entities/tag.entity.js';

@Injectable()
export class ContentMapper {
  public toCategoryResponse(entity: CategoryEntity): CategoryResponse {
    return {
      id: entity.id,
      slug: entity.slug,
      nameRo: entity.nameRo,
      nameEn: entity.nameEn,
      nameIt: entity.nameIt,
      descriptionRo: entity.descriptionRo,
      sortOrder: entity.sortOrder,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toTagResponse(entity: TagEntity): TagResponse {
    return {
      id: entity.id,
      slug: entity.slug,
      name: entity.name,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toTranslationResponse(
    entity: ArticleTranslationEntity,
  ): ArticleTranslationResponse {
    return {
      id: entity.id,
      locale: entity.locale,
      title: entity.title,
      excerpt: entity.excerpt,
      body: entity.body,
      seoTitle: entity.seoTitle,
      seoDescription: entity.seoDescription,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toArticleResponse(
    entity: ArticleEntity,
    requestedLocale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): ArticleResponse {
    const translations = entity.translations ?? [];
    const exactMatch = translations.find((item) => item.locale === requestedLocale);
    const defaultMatch = translations.find((item) => item.locale === DEFAULT_CONTENT_LOCALE);
    const resolved = exactMatch ?? defaultMatch ?? translations[0];

    if (!resolved) {
      throw new InternalServerErrorException(
        `Article "${entity.id}" has no translations available.`,
      );
    }

    const availableLocales = translations.map((item) => item.locale);
    const tags = (entity.tags ?? [])
      .slice()
      .sort((left, right) => left.slug.localeCompare(right.slug))
      .map((tag) => this.toTagResponse(tag));

    return {
      id: entity.id,
      slug: entity.slug,
      status: entity.status,
      authorId: entity.authorId,
      category: entity.category ? this.toCategoryResponse(entity.category) : null,
      coverMediaId: entity.coverMediaId,
      tags,
      requestedLocale,
      resolvedLocale: resolved.locale,
      isFallbackLocale: resolved.locale !== requestedLocale,
      availableLocales,
      translation: this.toTranslationResponse(resolved),
      publishedAt: entity.publishedAt ? entity.publishedAt.toISOString() : null,
      archivedAt: entity.archivedAt ? entity.archivedAt.toISOString() : null,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toRedirectResponse(
    redirect: SlugRedirectEntity,
    requestedLocale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): ArticleRedirectResponse {
    const querySuffix =
      requestedLocale === DEFAULT_CONTENT_LOCALE ? '' : `?locale=${requestedLocale}`;

    return {
      kind: 'redirect',
      statusCode: 301,
      fromSlug: redirect.fromSlug,
      toSlug: redirect.toSlug,
      location: `/api/v1/articles/by-slug/${redirect.toSlug}${querySuffix}`,
    };
  }
}
