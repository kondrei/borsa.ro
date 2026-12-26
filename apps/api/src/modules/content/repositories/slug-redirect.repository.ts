import { SLUG_REDIRECT_ENTITY_TYPE } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { SlugRedirectEntity } from '../entities/slug-redirect.entity.js';

export interface CreateSlugRedirectInput {
  readonly fromSlug: string;
  readonly toSlug: string;
  readonly articleId: string;
  readonly httpStatus?: number;
}

@Injectable()
export class SlugRedirectRepository {
  public constructor(
    @InjectRepository(SlugRedirectEntity)
    private readonly repository: Repository<SlugRedirectEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<SlugRedirectEntity> {
    return manager ? manager.getRepository(SlugRedirectEntity) : this.repository;
  }

  public findByFromSlug(
    fromSlug: string,
    manager?: EntityManager,
  ): Promise<SlugRedirectEntity | null> {
    return this.repo(manager).findOne({
      where: { entityType: SLUG_REDIRECT_ENTITY_TYPE.ARTICLE, fromSlug },
      relations: { article: true },
    });
  }

  public createAndSave(
    input: CreateSlugRedirectInput,
    manager?: EntityManager,
  ): Promise<SlugRedirectEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      entityType: SLUG_REDIRECT_ENTITY_TYPE.ARTICLE,
      fromSlug: input.fromSlug,
      toSlug: input.toSlug,
      articleId: input.articleId,
      httpStatus: input.httpStatus ?? 301,
    });
    return repository.save(entity);
  }

  public async updateTargetSlugForArticle(
    articleId: string,
    newToSlug: string,
    manager?: EntityManager,
  ): Promise<void> {
    await this.repo(manager)
      .createQueryBuilder()
      .update(SlugRedirectEntity)
      .set({ toSlug: newToSlug })
      .where('entity_type = :entityType', { entityType: SLUG_REDIRECT_ENTITY_TYPE.ARTICLE })
      .andWhere('article_id = :articleId', { articleId })
      .execute();
  }

  public async deleteByFromSlugAndArticleId(
    fromSlug: string,
    articleId: string,
    manager?: EntityManager,
  ): Promise<void> {
    await this.repo(manager).delete({
      entityType: SLUG_REDIRECT_ENTITY_TYPE.ARTICLE,
      fromSlug,
      articleId,
    });
  }
}
