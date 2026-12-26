import type {
  ConditionKind,
  ConditionPayload,
  ConditionSeverity,
  ConditionSource,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { ConditionSnapshotEntity } from '../entities/condition-snapshot.entity.js';

export interface UpsertConditionSnapshotInput {
  readonly kind: ConditionKind;
  readonly severity: ConditionSeverity;
  readonly source: ConditionSource;
  readonly summaryRo: string;
  readonly summaryEn: string | null;
  readonly summaryIt: string | null;
  readonly payload: ConditionPayload;
  readonly fetchedAt: Date;
  readonly expiresAt: Date;
  readonly isManualOverride: boolean;
  readonly overrideReason: string | null;
  readonly overriddenByUserId: number | null;
  readonly lastError: string | null;
}

@Injectable()
export class ConditionSnapshotRepository {
  public constructor(
    @InjectRepository(ConditionSnapshotEntity)
    private readonly repository: Repository<ConditionSnapshotEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<ConditionSnapshotEntity> {
    return manager ? manager.getRepository(ConditionSnapshotEntity) : this.repository;
  }

  public findByKind(
    kind: ConditionKind,
    manager?: EntityManager,
  ): Promise<ConditionSnapshotEntity | null> {
    return this.repo(manager).findOneBy({ kind });
  }

  public findAll(manager?: EntityManager): Promise<ConditionSnapshotEntity[]> {
    return this.repo(manager).find({
      order: { kind: 'ASC' },
    });
  }

  public async upsertSnapshot(
    input: UpsertConditionSnapshotInput,
    manager?: EntityManager,
  ): Promise<ConditionSnapshotEntity> {
    const repo = this.repo(manager);
    const existing = await repo.findOneBy({ kind: input.kind });

    if (existing) {
      existing.severity = input.severity;
      existing.source = input.source;
      existing.summaryRo = input.summaryRo;
      existing.summaryEn = input.summaryEn;
      existing.summaryIt = input.summaryIt;
      existing.payload = input.payload;
      existing.fetchedAt = input.fetchedAt;
      existing.expiresAt = input.expiresAt;
      existing.isManualOverride = input.isManualOverride;
      existing.overrideReason = input.overrideReason;
      existing.overriddenByUserId = input.overriddenByUserId;
      existing.lastError = input.lastError;
      return repo.save(existing);
    }

    const created = repo.create({
      kind: input.kind,
      severity: input.severity,
      source: input.source,
      summaryRo: input.summaryRo,
      summaryEn: input.summaryEn,
      summaryIt: input.summaryIt,
      payload: input.payload,
      fetchedAt: input.fetchedAt,
      expiresAt: input.expiresAt,
      isManualOverride: input.isManualOverride,
      overrideReason: input.overrideReason,
      overriddenByUserId: input.overriddenByUserId,
      lastError: input.lastError,
    });
    return repo.save(created);
  }

  public async recordLastError(
    kind: ConditionKind,
    errorMessage: string,
    manager?: EntityManager,
  ): Promise<ConditionSnapshotEntity | null> {
    const repo = this.repo(manager);
    const existing = await repo.findOneBy({ kind });
    if (!existing) {
      return null;
    }

    existing.lastError = errorMessage.slice(0, 500);
    return repo.save(existing);
  }
}
