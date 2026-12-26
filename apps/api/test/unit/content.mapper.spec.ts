import { describe, expect, it } from 'vitest';
import { ContentMapper } from '../../src/modules/content/content.mapper.js';
import type { ArticleTranslationEntity } from '../../src/modules/content/entities/article-translation.entity.js';
import type { ArticleEntity } from '../../src/modules/content/entities/article.entity.js';
import type { SlugRedirectEntity } from '../../src/modules/content/entities/slug-redirect.entity.js';

function buildTranslation(
  locale: 'ro' | 'en' | 'it',
  title: string,
): ArticleTranslationEntity {
  const now = new Date('2026-06-01T10:00:00.000Z');
  return {
    id: `00000000-0000-4000-8000-00000000000${locale === 'ro' ? '1' : locale === 'en' ? '2' : '3'}`,
    articleId: '11111111-1111-4111-8111-111111111111',
    locale,
    title,
    excerpt: `${title} excerpt`,
    body: `${title} body`,
    seoTitle: null,
    seoDescription: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function buildArticle(translations: ArticleTranslationEntity[]): ArticleEntity {
  const now = new Date('2026-06-01T10:00:00.000Z');
  return {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'partia-olimpica-borsa',
    status: 'published',
    authorId: '22222222-2222-4222-8222-222222222222',
    categoryId: null,
    coverMediaId: null,
    publishedAt: now,
    archivedAt: null,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    category: null,
    tags: [],
    translations,
  };
}

describe('ContentMapper', () => {
  const mapper = new ContentMapper();

  it('returns the requested locale when available', () => {
    const article = buildArticle([
      buildTranslation('ro', 'Pârtia Olimpică'),
      buildTranslation('en', 'Olympic Ski Slope'),
    ]);

    const mapped = mapper.toArticleResponse(article, 'en');

    expect(mapped.requestedLocale).toBe('en');
    expect(mapped.resolvedLocale).toBe('en');
    expect(mapped.isFallbackLocale).toBe(false);
    expect(mapped.translation.title).toBe('Olympic Ski Slope');
    expect(mapped.availableLocales).toEqual(['ro', 'en']);
  });

  it('falls back to Romanian ("ro") when requested locale is missing', () => {
    const article = buildArticle([buildTranslation('ro', 'Pârtia Olimpică')]);

    const mapped = mapper.toArticleResponse(article, 'it');

    expect(mapped.requestedLocale).toBe('it');
    expect(mapped.resolvedLocale).toBe('ro');
    expect(mapped.isFallbackLocale).toBe(true);
    expect(mapped.translation.title).toBe('Pârtia Olimpică');
  });

  it('maps SlugRedirectEntity into 301 redirect metadata preserving non-default locale', () => {
    const now = new Date('2026-06-01T10:00:00.000Z');
    const redirect: SlugRedirectEntity = {
      id: '33333333-3333-4333-8333-333333333333',
      entityType: 'article',
      fromSlug: 'old-slug',
      toSlug: 'new-slug',
      articleId: '11111111-1111-4111-8111-111111111111',
      httpStatus: 301,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    expect(mapper.toRedirectResponse(redirect, 'ro')).toEqual({
      kind: 'redirect',
      statusCode: 301,
      fromSlug: 'old-slug',
      toSlug: 'new-slug',
      location: '/api/v1/articles/by-slug/new-slug',
    });

    expect(mapper.toRedirectResponse(redirect, 'en')).toEqual({
      kind: 'redirect',
      statusCode: 301,
      fromSlug: 'old-slug',
      toSlug: 'new-slug',
      location: '/api/v1/articles/by-slug/new-slug?locale=en',
    });
  });
});
