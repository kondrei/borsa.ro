import { ARTICLE_STATUS, DEFAULT_CONTENT_LOCALE, type ContentLocale } from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import {
  createPaginatedResult,
  type PaginatedResult,
} from '../../common/pagination/paginated-result.js';
import { MEDIA_READ_PORT, type MediaReadPort } from '../../common/ports/media-read.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { assertArticleStatusTransition } from './article-state-machine.js';
import type {
  ArticleResponse,
  ArticleSlugResolutionResponse,
  CreateArticleRequest,
  ListArticlesQuery,
  ManageListArticlesQuery,
  TransitionArticleStatusRequest,
  UpdateArticleRequest,
} from './content.dto.js';
import { ContentMapper } from './content.mapper.js';
import { ArticleRepository } from './repositories/article.repository.js';
import { CategoryRepository } from './repositories/category.repository.js';
import { SlugRedirectRepository } from './repositories/slug-redirect.repository.js';
import { TagRepository } from './repositories/tag.repository.js';

@Injectable()
export class ArticlesService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly articleRepository: ArticleRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly tagRepository: TagRepository,
    private readonly slugRedirectRepository: SlugRedirectRepository,
    private readonly mapper: ContentMapper,
    @Inject(MEDIA_READ_PORT) private readonly mediaReadPort: MediaReadPort,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async listPublished(query: ListArticlesQuery): Promise<PaginatedResult<ArticleResponse>> {
    const { items, totalItems } = await this.articleRepository.findPublishedPaginated(query);
    const mapped = items.map((article) => this.mapper.toArticleResponse(article, query.locale));
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async listAll(query: ManageListArticlesQuery): Promise<PaginatedResult<ArticleResponse>> {
    const { items, totalItems } = await this.articleRepository.findAllPaginated(query);
    const mapped = items.map((article) => this.mapper.toArticleResponse(article, query.locale));
    return createPaginatedResult(mapped, totalItems, {
      page: query.page,
      limit: query.limit,
    });
  }

  public async resolvePublishedBySlug(
    slug: string,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<ArticleSlugResolutionResponse> {
    const article = await this.articleRepository.findBySlugWithRelations(
      slug,
      ARTICLE_STATUS.PUBLISHED,
    );
    if (article) {
      return {
        kind: 'article',
        article: this.mapper.toArticleResponse(article, locale),
      };
    }

    const redirect = await this.slugRedirectRepository.findByFromSlug(slug);
    if (redirect && redirect.article && redirect.article.status === ARTICLE_STATUS.PUBLISHED) {
      return this.mapper.toRedirectResponse(redirect, locale);
    }

    throw new NotFoundException(`Published article with slug "${slug}" was not found.`);
  }

  public async getById(
    id: number,
    locale: ContentLocale = DEFAULT_CONTENT_LOCALE,
  ): Promise<ArticleResponse> {
    const article = await this.articleRepository.findByIdWithRelations(id);
    if (!article) {
      throw new NotFoundException('Article not found.');
    }
    return this.mapper.toArticleResponse(article, locale);
  }

  public async create(
    author: AuthenticatedUser,
    input: CreateArticleRequest,
  ): Promise<ArticleResponse> {
    if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.coverMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced cover media asset does not exist.');
      }
    }

    const createdId = await this.dataSource.transaction(async (manager) => {
      const slugInUse = await this.articleRepository.existsBySlug(input.slug, manager);
      if (slugInUse) {
        throw new ConflictException(`Article slug "${input.slug}" is already in use.`);
      }

      const existingRedirect = await this.slugRedirectRepository.findByFromSlug(
        input.slug,
        manager,
      );
      if (existingRedirect) {
        throw new ConflictException(
          `Article slug "${input.slug}" is reserved by an existing slug redirect.`,
        );
      }

      const categoryId = input.categoryId ?? null;
      if (categoryId !== null) {
        const categoryExists = await this.categoryRepository.existsById(categoryId, manager);
        if (!categoryExists) {
          throw new BadRequestException('Referenced category does not exist.');
        }
      }

      const uniqueTagIds = [...new Set(input.tagIds)];
      const tags = await this.tagRepository.findByIds(uniqueTagIds, manager);
      if (tags.length !== uniqueTagIds.length) {
        throw new BadRequestException('One or more referenced tags do not exist.');
      }

      const article = await this.articleRepository.createAndSave(
        {
          slug: input.slug,
          authorId: author.id,
          categoryId,
          coverMediaId: input.coverMediaId ?? null,
          tags,
        },
        manager,
      );

      await this.articleRepository.upsertTranslations(
        article.id,
        input.translations.map((translation) => ({
          locale: translation.locale,
          title: translation.title,
          excerpt: translation.excerpt ?? null,
          body: translation.body,
          seoTitle: translation.seoTitle ?? null,
          seoDescription: translation.seoDescription ?? null,
        })),
        manager,
      );

      return article.id;
    });

    const loaded = await this.articleRepository.findByIdWithRelations(createdId);
    if (!loaded) {
      throw new InternalServerErrorException('Created article could not be reloaded.');
    }

    return this.mapper.toArticleResponse(loaded, DEFAULT_CONTENT_LOCALE);
  }

  public async update(id: number, input: UpdateArticleRequest): Promise<ArticleResponse> {
    if (input.coverMediaId !== undefined && input.coverMediaId !== null) {
      const mediaExists = await this.mediaReadPort.existsById(input.coverMediaId);
      if (!mediaExists) {
        throw new BadRequestException('Referenced cover media asset does not exist.');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      const article = await this.articleRepository.findByIdWithRelations(id, manager);
      if (!article) {
        throw new NotFoundException('Article not found.');
      }

      if (input.categoryId !== undefined) {
        if (input.categoryId !== null) {
          const categoryExists = await this.categoryRepository.existsById(
            input.categoryId,
            manager,
          );
          if (!categoryExists) {
            throw new BadRequestException('Referenced category does not exist.');
          }
        }
        article.categoryId = input.categoryId;
      }

      if (input.coverMediaId !== undefined) {
        article.coverMediaId = input.coverMediaId;
      }

      if (input.tagIds !== undefined) {
        const uniqueTagIds = [...new Set(input.tagIds)];
        const tags = await this.tagRepository.findByIds(uniqueTagIds, manager);
        if (tags.length !== uniqueTagIds.length) {
          throw new BadRequestException('One or more referenced tags do not exist.');
        }
        article.tags = tags;
      }

      if (input.slug !== undefined && input.slug !== article.slug) {
        const newSlug = input.slug;
        const oldSlug = article.slug;

        const slugInUse = await this.articleRepository.existsBySlug(newSlug, manager);
        if (slugInUse) {
          throw new ConflictException(`Article slug "${newSlug}" is already in use.`);
        }

        const existingRedirect = await this.slugRedirectRepository.findByFromSlug(newSlug, manager);
        if (existingRedirect && existingRedirect.articleId !== article.id) {
          throw new ConflictException(
            `Article slug "${newSlug}" is reserved by another article redirect.`,
          );
        }

        if (existingRedirect && existingRedirect.articleId === article.id) {
          await this.slugRedirectRepository.deleteByFromSlugAndArticleId(
            newSlug,
            article.id,
            manager,
          );
        }

        article.slug = newSlug;
        await this.articleRepository.save(article, manager);

        await this.slugRedirectRepository.updateTargetSlugForArticle(article.id, newSlug, manager);

        await this.slugRedirectRepository.createAndSave(
          {
            fromSlug: oldSlug,
            toSlug: newSlug,
            articleId: article.id,
            httpStatus: 301,
          },
          manager,
        );
      } else {
        await this.articleRepository.save(article, manager);
      }

      if (input.translations !== undefined) {
        await this.articleRepository.upsertTranslations(
          article.id,
          input.translations.map((translation) => ({
            locale: translation.locale,
            title: translation.title,
            excerpt: translation.excerpt ?? null,
            body: translation.body,
            seoTitle: translation.seoTitle ?? null,
            seoDescription: translation.seoDescription ?? null,
          })),
          manager,
        );
      }
    });

    const reloaded = await this.articleRepository.findByIdWithRelations(id);
    if (!reloaded) {
      throw new InternalServerErrorException('Updated article could not be reloaded.');
    }

    return this.mapper.toArticleResponse(reloaded, DEFAULT_CONTENT_LOCALE);
  }

  public async transitionStatus(
    id: number,
    input: TransitionArticleStatusRequest,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<ArticleResponse> {
    const article = await this.articleRepository.findByIdWithRelations(id);
    if (!article) {
      throw new NotFoundException('Article not found.');
    }

    const previousStatus = article.status;
    assertArticleStatusTransition(previousStatus, input.status);

    const now = new Date();
    article.status = input.status;
    if (input.status === ARTICLE_STATUS.PUBLISHED) {
      article.publishedAt = now;
    } else if (input.status === ARTICLE_STATUS.ARCHIVED) {
      article.archivedAt = now;
    }

    const saved = await this.articleRepository.save(article);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.ARTICLE_STATUS_CHANGED,
      targetType: 'article',
      targetId: saved.id,
      correlationId,
      metadata: {
        slug: saved.slug,
        previousStatus,
        nextStatus: saved.status,
      },
      occurredAt: now,
    });

    return this.mapper.toArticleResponse(saved, DEFAULT_CONTENT_LOCALE);
  }

  public async deleteById(
    id: number,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<{ readonly deleted: true; readonly id: number }> {
    const article = await this.articleRepository.findById(id);
    if (!article) {
      throw new NotFoundException('Article not found.');
    }

    await this.articleRepository.softDeleteById(article.id);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.ARTICLE_DELETED,
      targetType: 'article',
      targetId: article.id,
      correlationId,
      metadata: {
        slug: article.slug,
        status: article.status,
        authorId: article.authorId,
      },
      occurredAt: new Date(),
    });

    return { deleted: true, id: article.id };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
