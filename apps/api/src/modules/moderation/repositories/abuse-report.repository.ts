import {
  ABUSE_REPORT_STATUS,
  type AbuseReportReason,
  type ListAbuseReportsQuery,
  type ModerationTargetType,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { AbuseReportEntity } from '../entities/abuse-report.entity.js';

export interface CreateAbuseReportData {
  readonly targetType: ModerationTargetType;
  readonly targetId: number;
  readonly reporterId: number | null;
  readonly reporterIpHash: string | null;
  readonly reason: AbuseReportReason;
  readonly details: string | null;
}

@Injectable()
export class AbuseReportRepository {
  public constructor(
    @InjectRepository(AbuseReportEntity)
    private readonly repository: Repository<AbuseReportEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<AbuseReportEntity> {
    return manager ? manager.getRepository(AbuseReportEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<AbuseReportEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public createAndSave(
    data: CreateAbuseReportData,
    manager?: EntityManager,
  ): Promise<AbuseReportEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      targetType: data.targetType,
      targetId: data.targetId,
      reporterId: data.reporterId,
      reporterIpHash: data.reporterIpHash,
      reason: data.reason,
      details: data.details,
      status: ABUSE_REPORT_STATUS.OPEN,
      reviewedById: null,
      reviewedAt: null,
      resolutionNote: null,
    });
    return repository.save(entity);
  }

  public save(entity: AbuseReportEntity, manager?: EntityManager): Promise<AbuseReportEntity> {
    return this.repo(manager).save(entity);
  }

  public async findPaginated(
    query: ListAbuseReportsQuery,
  ): Promise<{ readonly items: AbuseReportEntity[]; readonly total: number }> {
    const qb = this.repository.createQueryBuilder('report');

    if (query.status) {
      qb.andWhere('report.status = :status', { status: query.status });
    }
    if (query.targetType) {
      qb.andWhere('report.target_type = :targetType', { targetType: query.targetType });
    }
    if (query.reason) {
      qb.andWhere('report.reason = :reason', { reason: query.reason });
    }

    const [items, total] = await qb
      .orderBy('report.created_at', 'DESC')
      .addOrderBy('report.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return { items, total };
  }
}
