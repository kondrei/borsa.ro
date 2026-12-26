import {
  BUSINESS_CLAIM_STATUS,
  type ListBusinessClaimsQuery,
  type PaginationQuery,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { BusinessClaimRequestEntity } from '../entities/business-claim-request.entity.js';

export interface CreateBusinessClaimRecordInput {
  readonly businessListingId: number;
  readonly claimantUserId: number;
  readonly evidenceNote: string;
  readonly evidenceMediaId: number | null;
}

@Injectable()
export class BusinessClaimRequestRepository {
  public constructor(
    @InjectRepository(BusinessClaimRequestEntity)
    private readonly repository: Repository<BusinessClaimRequestEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<BusinessClaimRequestEntity> {
    return manager ? manager.getRepository(BusinessClaimRequestEntity) : this.repository;
  }

  public findById(
    id: number,
    manager?: EntityManager,
  ): Promise<BusinessClaimRequestEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public existsPendingForListingAndUser(
    businessListingId: number,
    claimantUserId: number,
    manager?: EntityManager,
  ): Promise<boolean> {
    return this.repo(manager).existsBy({
      businessListingId,
      claimantUserId,
      status: BUSINESS_CLAIM_STATUS.PENDING,
    });
  }

  public async findPaginated(
    query: ListBusinessClaimsQuery,
  ): Promise<{
    readonly items: readonly BusinessClaimRequestEntity[];
    readonly totalItems: number;
  }> {
    const qb = this.repository.createQueryBuilder('claim');

    if (query.status !== undefined) {
      qb.andWhere('claim.status = :status', { status: query.status });
    }

    if (query.businessListingId !== undefined) {
      qb.andWhere('claim.businessListingId = :businessListingId', {
        businessListingId: query.businessListingId,
      });
    }

    const offset = (query.page - 1) * query.limit;
    const [items, totalItems] = await qb
      .orderBy('claim.createdAt', 'DESC')
      .addOrderBy('claim.id', 'DESC')
      .skip(offset)
      .take(query.limit)
      .getManyAndCount();

    return { items, totalItems };
  }

  public async findByClaimantPaginated(
    claimantUserId: number,
    query: PaginationQuery,
  ): Promise<{
    readonly items: readonly BusinessClaimRequestEntity[];
    readonly totalItems: number;
  }> {
    const offset = (query.page - 1) * query.limit;
    const [items, totalItems] = await this.repository
      .createQueryBuilder('claim')
      .where('claim.claimantUserId = :claimantUserId', { claimantUserId })
      .orderBy('claim.createdAt', 'DESC')
      .addOrderBy('claim.id', 'DESC')
      .skip(offset)
      .take(query.limit)
      .getManyAndCount();

    return { items, totalItems };
  }

  public createAndSave(
    input: CreateBusinessClaimRecordInput,
    manager?: EntityManager,
  ): Promise<BusinessClaimRequestEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      businessListingId: input.businessListingId,
      claimantUserId: input.claimantUserId,
      status: BUSINESS_CLAIM_STATUS.PENDING,
      evidenceNote: input.evidenceNote,
      evidenceMediaId: input.evidenceMediaId,
      reviewedByUserId: null,
      reviewedAt: null,
      reviewNote: null,
    });
    return repository.save(entity);
  }

  public save(
    entity: BusinessClaimRequestEntity,
    manager?: EntityManager,
  ): Promise<BusinessClaimRequestEntity> {
    return this.repo(manager).save(entity);
  }

  public async rejectOtherPendingClaims(
    businessListingId: number,
    approvedClaimId: number,
    reviewerUserId: number,
    reviewedAt: Date,
    reviewNote: string,
    manager?: EntityManager,
  ): Promise<number> {
    const result = await this.repo(manager)
      .createQueryBuilder()
      .update(BusinessClaimRequestEntity)
      .set({
        status: BUSINESS_CLAIM_STATUS.REJECTED,
        reviewedByUserId: reviewerUserId,
        reviewedAt,
        reviewNote,
      })
      .where('business_listing_id = :businessListingId', { businessListingId })
      .andWhere('id != :approvedClaimId', { approvedClaimId })
      .andWhere('status = :pendingStatus', { pendingStatus: BUSINESS_CLAIM_STATUS.PENDING })
      .andWhere('deleted_at IS NULL')
      .execute();

    return result.affected ?? 0;
  }
}
