import {
  COMMUNITY_POST_KIND,
  COMMUNITY_POST_STATUS,
  type CommunityPostKind,
  type CommunityPostStatus,
  type ListCommunityPostsQuery,
  type ListModerationQueueQuery,
  type ListMyCommunityPostsQuery,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import {
  CommunityPostEntity,
  type MemorialConsentRecord,
} from '../entities/community-post.entity.js';

export interface CreateCommunityPostData {
  readonly authorId: number;
  readonly kind: CommunityPostKind;
  readonly status: CommunityPostStatus;
  readonly title: string;
  readonly body: string;
  readonly priceRon: number | null;
  readonly locationLabel: string | null;
  readonly mediaAssetId: number | null;
  readonly contactName: string | null;
  readonly contactPhone: string | null;
  readonly contactEmail: string | null;
  readonly memorialConsent: MemorialConsentRecord | null;
  readonly submittedAt: Date | null;
}

@Injectable()
export class CommunityPostRepository {
  public constructor(
    @InjectRepository(CommunityPostEntity)
    private readonly repository: Repository<CommunityPostEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<CommunityPostEntity> {
    return manager ? manager.getRepository(CommunityPostEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<CommunityPostEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public findPublishedById(
    id: number,
    manager?: EntityManager,
  ): Promise<CommunityPostEntity | null> {
    return this.repo(manager).findOneBy({
      id,
      status: COMMUNITY_POST_STATUS.PUBLISHED,
    });
  }

  public existsById(id: number, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ id });
  }

  public createAndSave(
    data: CreateCommunityPostData,
    manager?: EntityManager,
  ): Promise<CommunityPostEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      authorId: data.authorId,
      kind: data.kind,
      status: data.status,
      title: data.title,
      body: data.body,
      priceRon: data.priceRon,
      locationLabel: data.locationLabel,
      mediaAssetId: data.mediaAssetId,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      contactEmail: data.contactEmail,
      memorialConsent: data.memorialConsent,
      submittedAt: data.submittedAt,
      publishedAt: null,
    });
    return repository.save(entity);
  }

  public save(entity: CommunityPostEntity, manager?: EntityManager): Promise<CommunityPostEntity> {
    return this.repo(manager).save(entity);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<boolean> {
    const result = await this.repo(manager).softDelete({ id });
    return (result.affected ?? 0) > 0;
  }

  public countSmallAdsInWindow(
    authorId: number,
    windowStart: Date,
    windowEnd: Date,
    manager?: EntityManager,
  ): Promise<number> {
    return this.repo(manager)
      .createQueryBuilder('post')
      .where('post.author_id = :authorId', { authorId })
      .andWhere('post.kind = :kind', { kind: COMMUNITY_POST_KIND.SMALL_AD })
      .andWhere('post.created_at >= :windowStart', { windowStart })
      .andWhere('post.created_at < :windowEnd', { windowEnd })
      .getCount();
  }

  public async findPublishedPaginated(
    query: ListCommunityPostsQuery,
  ): Promise<{ readonly items: CommunityPostEntity[]; readonly total: number }> {
    const qb = this.repository
      .createQueryBuilder('post')
      .where('post.status = :status', { status: COMMUNITY_POST_STATUS.PUBLISHED });

    if (query.kind) {
      qb.andWhere('post.kind = :kind', { kind: query.kind });
    }

    const [items, total] = await qb
      .orderBy('post.published_at', 'DESC', 'NULLS LAST')
      .addOrderBy('post.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return { items, total };
  }

  public async findByAuthorPaginated(
    authorId: number,
    query: ListMyCommunityPostsQuery,
  ): Promise<{ readonly items: CommunityPostEntity[]; readonly total: number }> {
    const qb = this.repository
      .createQueryBuilder('post')
      .where('post.author_id = :authorId', { authorId });

    if (query.kind) {
      qb.andWhere('post.kind = :kind', { kind: query.kind });
    }

    if (query.status) {
      qb.andWhere('post.status = :status', { status: query.status });
    }

    const [items, total] = await qb
      .orderBy('post.created_at', 'DESC')
      .addOrderBy('post.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return { items, total };
  }

  public async findModerationQueuePaginated(
    query: ListModerationQueueQuery,
  ): Promise<{ readonly items: CommunityPostEntity[]; readonly total: number }> {
    const qb = this.repository.createQueryBuilder('post');

    if (query.status) {
      qb.where('post.status = :status', { status: query.status });
    } else {
      qb.where('post.status IN (:...statuses)', {
        statuses: [COMMUNITY_POST_STATUS.PENDING_REVIEW, COMMUNITY_POST_STATUS.FLAGGED],
      });
    }

    if (query.kind) {
      qb.andWhere('post.kind = :kind', { kind: query.kind });
    }

    const [items, total] = await qb
      .orderBy('post.submitted_at', 'ASC', 'NULLS LAST')
      .addOrderBy('post.created_at', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return { items, total };
  }
}
