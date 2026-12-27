import {
  ABUSE_REPORT_STATUS,
  type AbuseReportReason,
  type AbuseReportStatus,
  type ModerationTargetType,
} from '@borsa/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
  VersionColumn,
} from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { UserEntity } from '../../auth/entities/user.entity.js';

@Entity({ name: 'abuse_reports' })
@Index('IDX_abuse_reports_status_created', ['status', 'createdAt'])
@Index('IDX_abuse_reports_target', ['targetType', 'targetId'])
export class AbuseReportEntity extends BaseEntity {
  @Column({ name: 'target_type', type: 'varchar', length: 32 })
  public targetType!: ModerationTargetType;

  @Column({ name: 'target_id', type: 'integer' })
  public targetId!: number;

  @Column({ name: 'reporter_id', type: 'integer', nullable: true })
  public reporterId!: number | null;

  @Column({ name: 'reporter_ip_hash', type: 'varchar', length: 64, nullable: true })
  public reporterIpHash!: string | null;

  @Column({ name: 'reason', type: 'varchar', length: 32 })
  public reason!: AbuseReportReason;

  @Column({ name: 'details', type: 'text', nullable: true })
  public details!: string | null;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 32,
    default: ABUSE_REPORT_STATUS.OPEN,
  })
  public status!: AbuseReportStatus;

  @Column({ name: 'reviewed_by_id', type: 'integer', nullable: true })
  public reviewedById!: number | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  public reviewedAt!: Date | null;

  @Column({ name: 'resolution_note', type: 'text', nullable: true })
  public resolutionNote!: string | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reporter_id' })
  public reporter?: Relation<UserEntity> | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewed_by_id' })
  public reviewedBy?: Relation<UserEntity> | null;
}
