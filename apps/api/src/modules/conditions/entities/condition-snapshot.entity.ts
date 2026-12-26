import {
  CONDITION_SEVERITY,
  CONDITION_SOURCE,
  type ConditionKind,
  type ConditionPayload,
  type ConditionSeverity,
  type ConditionSource,
} from '@borsa/shared';
import { Column, Entity, Index, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';

@Entity({ name: 'condition_snapshots' })
@Index('UQ_condition_snapshots_kind', ['kind'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_condition_snapshots_expires_at', ['expiresAt'])
export class ConditionSnapshotEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 32 })
  public kind!: ConditionKind;

  @Column({ type: 'varchar', length: 24, default: CONDITION_SEVERITY.NORMAL })
  public severity!: ConditionSeverity;

  @Column({ type: 'varchar', length: 24, default: CONDITION_SOURCE.UPSTREAM })
  public source!: ConditionSource;

  @Column({ name: 'summary_ro', type: 'varchar', length: 500 })
  public summaryRo!: string;

  @Column({ name: 'summary_en', type: 'varchar', length: 500, nullable: true })
  public summaryEn!: string | null;

  @Column({ name: 'summary_it', type: 'varchar', length: 500, nullable: true })
  public summaryIt!: string | null;

  @Column({ type: 'jsonb' })
  public payload!: ConditionPayload;

  @Column({ name: 'fetched_at', type: 'timestamptz' })
  public fetchedAt!: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  public expiresAt!: Date;

  @Column({ name: 'is_manual_override', type: 'boolean', default: false })
  public isManualOverride!: boolean;

  @Column({ name: 'override_reason', type: 'varchar', length: 500, nullable: true })
  public overrideReason!: string | null;

  @Column({ name: 'overridden_by_user_id', type: 'integer', nullable: true })
  public overriddenByUserId!: number | null;

  @Column({ name: 'last_error', type: 'varchar', length: 500, nullable: true })
  public lastError!: string | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;
}
