import {
  ARTICLE_STATUS,
  type ArticleStatus,
  type ListArticlesQuery,
  type ManageListArticlesQuery,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, type EntityManager, type Repository } from 'typeorm';
import { ArticleTranslationEntity } from '../entities/article-translation.entity.js';
import { ArticleEntity } from '../entities/article.entity.js';
import type { TagEntity } from '../entities/tag.entity.js';

export interface CreateArticleRecordInput {
  readonly slug: string;
  readonly authorId: number;
  readonly categoryId: number | null;
  readonly coverMediaId: number | null;
  readonly tags: TagEntity[];
}

export interface UpsertArticleTranslationInput {
  readonly locale: ArticleTranslationEntity['locale'];
  readonly title: string;
  readonly excerpt: string | null;
  readonly body: string;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
}

@Injectable()
export class ArticleRepository {
  public constructor(
    @InjectRepository(ArticleEntity)
    private readonly repository: Repository<ArticleEntity>,
    @InjectRepository(ArticleTranslationEntity)
    private readonly translationRepository: Repository<ArticleTranslationEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<ArticleEntity> {
    return manager ? manager.getRepository(ArticleEntity) : this.repository;
  }

  private translationRepo(manager?: EntityManager): Repository<ArticleTranslationEntity> {
    return manager ? manager.getRepository(ArticleTranslationEntity) : this.translationRepository;
  }

  public findById(id: number, manager?: EntityManager): Promise<ArticleEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findByIdWithRelations(id: number, manager?: EntityManager): Promise<ArticleEntity | null> {
    return this.repo(manager).findOne({
      where: { id },
      relations: {
        category: true,
        tags: true,
        translations: true,
      },
    });
  }

  public findBySlugWithRelations(
    slug: string,
    status?: ArticleStatus,
    manager?: EntityManager,
  ): Promise<ArticleEntity | null> {
    return this.repo(manager).findOne({
      where: status ? { slug, status } : { slug },
      relations: {
        category: true,
        tags: true,
        translations: true,
      },
    });
  }

  public existsBySlug(slug: string, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ slug });
  }

  public async findPublishedPaginated(
    query: ListArticlesQuery,
  ): Promise<{ readonly items: readonly ArticleEntity[]; readonly totalItems: number }> {
    const qb = this.repository
      .createQueryBuilder('article')
      .select('article.id', 'id')
      .addSelect('article.publishedAt', 'publishedAt')
      .addSelect('article.createdAt', 'createdAt')
      .where('article.status = :status', { status: ARTICLE_STATUS.PUBLISHED });

    if (query.categorySlug) {
      qb.innerJoin('article.category', 'category', 'category.slug = :categorySlug', {
        categorySlug: query.categorySlug,
      });
    }

    if (query.tagSlug) {
      qb.innerJoin('article.tags', 'tag', 'tag.slug = :tagSlug', {
        tagSlug: query.tagSlug,
      });
    }

    const countQb = qb.clone().select('COUNT(DISTINCT article.id)', 'total');
    const rawCount = await countQb.getRawOne<{ total: string }>();
    const totalItems = Number(rawCount?.total ?? 0);

    if (totalItems === 0) {
      return { items: [], totalItems: 0 };
    }

    const offset = (query.page - 1) * query.limit;
    const rawIds = await qb
      .distinct(true)
      .orderBy('article.publishedAt', 'DESC', 'NULLS LAST')
      .addOrderBy('article.createdAt', 'DESC')
      .offset(offset)
      .limit(query.limit)
      .getRawMany<{ id: number }>();

    const ids = rawIds.map((row) => Number(row.id));
    if (ids.length === 0) {
      return { items: [], totalItems };
    }

    const loaded = await this.repository.find({
      where: { id: In(ids) },
      relations: {
        category: true,
        tags: true,
        translations: true,
      },
    });

    const byId = new Map(loaded.map((article) => [article.id, article]));
    const ordered: ArticleEntity[] = [];
    for (const id of ids) {
      const match = byId.get(id);
      if (match) {
        ordered.push(match);
      }
    }

    return { items: ordered, totalItems };
  }

  public async findAllPaginated(
    query: ManageListArticlesQuery,
  ): Promise<{ readonly items: readonly ArticleEntity[]; readonly totalItems: number }> {
    const qb = this.repository
      .createQueryBuilder('article')
      .select('article.id', 'id')
      .addSelect('article.updatedAt', 'updatedAt')
      .addSelect('article.createdAt', 'createdAt');

    if (query.status !== undefined) {
      qb.andWhere('article.status = :status', { status: query.status });
    }

    if (query.categorySlug) {
      qb.innerJoin('article.category', 'category', 'category.slug = :categorySlug', {
        categorySlug: query.categorySlug,
      });
    }

    if (query.tagSlug) {
      qb.innerJoin('article.tags', 'tag', 'tag.slug = :tagSlug', {
        tagSlug: query.tagSlug,
      });
    }

    if (query.search !== undefined) {
      const pattern = `%${query.search.replace(/[\\%_]/g, '\\$&')}%`;
      qb.leftJoin('article.translations', 'translation');
      qb.andWhere('(article.slug ILIKE :search OR translation.title ILIKE :search)', {
        search: pattern,
      });
    }

    const countQb = qb.clone().select('COUNT(DISTINCT article.id)', 'total');
    const rawCount = await countQb.getRawOne<{ total: string }>();
    const totalItems = Number(rawCount?.total ?? 0);

    if (totalItems === 0) {
      return { items: [], totalItems: 0 };
    }

    const offset = (query.page - 1) * query.limit;
    const rawIds = await qb
      .distinct(true)
      .orderBy('article.updatedAt', 'DESC')
      .addOrderBy('article.id', 'DESC')
      .offset(offset)
      .limit(query.limit)
      .getRawMany<{ id: number }>();

    const ids = rawIds.map((row) => Number(row.id));
    if (ids.length === 0) {
      return { items: [], totalItems };
    }

    const loaded = await this.repository.find({
      where: { id: In(ids) },
      relations: {
        category: true,
        tags: true,
        translations: true,
      },
    });

    const byId = new Map(loaded.map((article) => [article.id, article]));
    const ordered: ArticleEntity[] = [];
    for (const id of ids) {
      const match = byId.get(id);
      if (match) {
        ordered.push(match);
      }
    }

    return { items: ordered, totalItems };
  }

  public createAndSave(
    input: CreateArticleRecordInput,
    manager?: EntityManager,
  ): Promise<ArticleEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      slug: input.slug,
      status: ARTICLE_STATUS.DRAFT,
      authorId: input.authorId,
      categoryId: input.categoryId,
      coverMediaId: input.coverMediaId,
      publishedAt: null,
      archivedAt: null,
      tags: input.tags,
    });
    return repository.save(entity);
  }

  public save(entity: ArticleEntity, manager?: EntityManager): Promise<ArticleEntity> {
    return this.repo(manager).save(entity);
  }

  public async upsertTranslations(
    articleId: number,
    inputs: readonly UpsertArticleTranslationInput[],
    manager?: EntityManager,
  ): Promise<ArticleTranslationEntity[]> {
    const repository = this.translationRepo(manager);
    const existing = await repository.findBy({ articleId });
    const existingByLocale = new Map(existing.map((item) => [item.locale, item]));
    const toSave: ArticleTranslationEntity[] = [];

    for (const input of inputs) {
      const current = existingByLocale.get(input.locale);
      if (current) {
        current.title = input.title;
        current.excerpt = input.excerpt;
        current.body = input.body;
        current.seoTitle = input.seoTitle;
        current.seoDescription = input.seoDescription;
        toSave.push(current);
      } else {
        toSave.push(
          repository.create({
            articleId,
            locale: input.locale,
            title: input.title,
            excerpt: input.excerpt,
            body: input.body,
            seoTitle: input.seoTitle,
            seoDescription: input.seoDescription,
          }),
        );
      }
    }

    return repository.save(toSave);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
