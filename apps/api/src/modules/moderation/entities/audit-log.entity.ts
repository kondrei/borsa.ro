import type { UserRole } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { UserEntity } from '../../auth/entities/user.entity.js';

@Entity({ name: 'audit_logs' })
@Index('IDX_audit_logs_action_occurred', ['action', 'occurredAt'])
@Index('IDX_audit_logs_target', ['targetType', 'targetId'])
@Index('IDX_audit_logs_actor_occurred', ['actorId', 'occurredAt'])
export class AuditLogEntity extends BaseEntity {
  @Column({ name: 'actor_id', type: 'integer', nullable: true })
  public actorId!: number | null;

  @Column({ name: 'actor_role', type: 'varchar', length: 32, nullable: true })
  public actorRole!: UserRole | null;

  @Column({ name: 'action', type: 'varchar', length: 80 })
  public action!: string;

  @Column({ name: 'target_type', type: 'varchar', length: 32 })
  public targetType!: string;

  @Column({ name: 'target_id', type: 'integer', nullable: true })
  public targetId!: number | null;

  @Column({ name: 'correlation_id', type: 'varchar', length: 64, nullable: true })
  public correlationId!: string | null;

  @Column({ name: 'metadata', type: 'jsonb', default: () => "'{}'" })
  public metadata!: Record<string, unknown>;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  public occurredAt!: Date;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'actor_id' })
  public actor?: Relation<UserEntity> | null;
}
