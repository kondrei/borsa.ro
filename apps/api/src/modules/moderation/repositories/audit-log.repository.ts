import type { ListAuditLogsQuery, UserRole } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { AuditLogEntity } from '../entities/audit-log.entity.js';

export interface CreateAuditLogData {
  readonly actorId: number | null;
  readonly actorRole: UserRole | null;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: number | null;
  readonly correlationId: string | null;
  readonly metadata: Record<string, unknown>;
  readonly occurredAt: Date;
}

@Injectable()
export class AuditLogRepository {
  public constructor(
    @InjectRepository(AuditLogEntity)
    private readonly repository: Repository<AuditLogEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<AuditLogEntity> {
    return manager ? manager.getRepository(AuditLogEntity) : this.repository;
  }

  public createAndSave(data: CreateAuditLogData, manager?: EntityManager): Promise<AuditLogEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      actorId: data.actorId,
      actorRole: data.actorRole,
      action: data.action,
      targetType: data.targetType,
      targetId: data.targetId,
      correlationId: data.correlationId,
      metadata: data.metadata,
      occurredAt: data.occurredAt,
    });
    return repository.save(entity);
  }

  public async findPaginated(
    query: ListAuditLogsQuery,
  ): Promise<{ readonly items: AuditLogEntity[]; readonly total: number }> {
    const qb = this.repository.createQueryBuilder('log');

    if (query.action) {
      qb.andWhere('log.action = :action', { action: query.action });
    }
    if (query.actorId !== undefined) {
      qb.andWhere('log.actor_id = :actorId', { actorId: query.actorId });
    }
    if (query.targetType) {
      qb.andWhere('log.target_type = :targetType', { targetType: query.targetType });
    }
    if (query.targetId !== undefined) {
      qb.andWhere('log.target_id = :targetId', { targetId: query.targetId });
    }

    const [items, total] = await qb
      .orderBy('log.occurred_at', 'DESC')
      .addOrderBy('log.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return { items, total };
  }
}
