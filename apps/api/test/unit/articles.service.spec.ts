import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { MediaReadPort } from '../../src/common/ports/media-read.port.js';
import { ArticlesService } from '../../src/modules/content/articles.service.js';
import { ContentMapper } from '../../src/modules/content/content.mapper.js';
import type { ArticleEntity } from '../../src/modules/content/entities/article.entity.js';
import type { SlugRedirectEntity } from '../../src/modules/content/entities/slug-redirect.entity.js';
import type { ArticleRepository } from '../../src/modules/content/repositories/article.repository.js';
import type { CategoryRepository } from '../../src/modules/content/repositories/category.repository.js';
import type { SlugRedirectRepository } from '../../src/modules/content/repositories/slug-redirect.repository.js';
import type { TagRepository } from '../../src/modules/content/repositories/tag.repository.js';

function createPublishedArticle(overrides: Partial<ArticleEntity> = {}): ArticleEntity {
  const now = new Date('2026-06-01T10:00:00.000Z');
  return {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'muntii-rodnei',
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
    translations: [
      {
        id: '99999999-9999-4999-8999-999999999999',
        articleId: '11111111-1111-4111-8111-111111111111',
        locale: 'ro',
        title: 'Munții Rodnei',
        excerpt: 'Ghid turistic',
        body: 'Conținut complet',
        seoTitle: null,
        seoDescription: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    ],
    ...overrides,
  };
}

describe('ArticlesService', () => {
  function createService() {
    const dataSource = {
      transaction: vi.fn(),
    } as unknown as DataSource;

    const articleRepository = {
      findById: vi.fn(),
      findByIdWithRelations: vi.fn(),
      findBySlugWithRelations: vi.fn(),
      existsBySlug: vi.fn(),
      findPublishedPaginated: vi.fn(),
      createAndSave: vi.fn(),
      save: vi.fn(),
      upsertTranslations: vi.fn(),
      softDeleteById: vi.fn(),
    } as unknown as ArticleRepository;

    const categoryRepository = {
      existsById: vi.fn(),
    } as unknown as CategoryRepository;

    const tagRepository = {
      findByIds: vi.fn(),
    } as unknown as TagRepository;

    const slugRedirectRepository = {
      findByFromSlug: vi.fn(),
      createAndSave: vi.fn(),
      updateTargetSlugForArticle: vi.fn(),
      deleteByFromSlugAndArticleId: vi.fn(),
    } as unknown as SlugRedirectRepository;

    const mediaReadPort: MediaReadPort = {
      findById: vi.fn(),
      existsById: vi.fn().mockResolvedValue(true),
    };

    const service = new ArticlesService(
      dataSource,
      articleRepository,
      categoryRepository,
      tagRepository,
      slugRedirectRepository,
      new ContentMapper(),
      mediaReadPort,
    );

    return { service, articleRepository, slugRedirectRepository };
  }

  it('resolves a published article by old slug into 301 redirect metadata', async () => {
    const { service, articleRepository, slugRedirectRepository } = createService();
    const published = createPublishedArticle({ slug: 'parcul-national-muntii-rodnei' });
    const now = new Date('2026-06-01T10:00:00.000Z');
    const redirect: SlugRedirectEntity = {
      id: '33333333-3333-4333-8333-333333333333',
      entityType: 'article',
      fromSlug: 'muntii-rodnei',
      toSlug: 'parcul-national-muntii-rodnei',
      articleId: published.id,
      httpStatus: 301,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      article: published,
    };

    vi.mocked(articleRepository.findBySlugWithRelations).mockResolvedValue(null);
    vi.mocked(slugRedirectRepository.findByFromSlug).mockResolvedValue(redirect);

    const resolution = await service.resolvePublishedBySlug('muntii-rodnei', 'en');

    expect(resolution).toEqual({
      kind: 'redirect',
      statusCode: 301,
      fromSlug: 'muntii-rodnei',
      toSlug: 'parcul-national-muntii-rodnei',
      location: '/api/v1/articles/by-slug/parcul-national-muntii-rodnei?locale=en',
    });
  });

  it('throws 404 when a redirect points to a non-published article', async () => {
    const { service, articleRepository, slugRedirectRepository } = createService();
    const draft = createPublishedArticle({ status: 'draft' });
    const now = new Date('2026-06-01T10:00:00.000Z');

    vi.mocked(articleRepository.findBySlugWithRelations).mockResolvedValue(null);
    vi.mocked(slugRedirectRepository.findByFromSlug).mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      entityType: 'article',
      fromSlug: 'old-draft',
      toSlug: 'new-draft',
      articleId: draft.id,
      httpStatus: 301,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      article: draft,
    });

    await expect(service.resolvePublishedBySlug('old-draft', 'ro')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('enforces state machine on status transitions', async () => {
    const { service, articleRepository } = createService();
    const draft = createPublishedArticle({ status: 'draft', publishedAt: null });

    vi.mocked(articleRepository.findByIdWithRelations).mockResolvedValueOnce(draft);
    vi.mocked(articleRepository.save).mockImplementation(async (entity) => entity);

    const published = await service.transitionStatus(draft.id, { status: 'published' });
    expect(published.status).toBe('published');
    expect(published.publishedAt).not.toBeNull();

    vi.mocked(articleRepository.findByIdWithRelations).mockResolvedValueOnce(
      createPublishedArticle({ status: 'draft', publishedAt: null }),
    );
    await expect(
      service.transitionStatus(draft.id, { status: 'archived' }),
    ).rejects.toThrow(ConflictException);
  });
});
