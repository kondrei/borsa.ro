import type {
  CommunityPostStatus,
  ModerationDecisionAction,
  ModerationTargetType,
} from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { UserEntity } from '../../auth/entities/user.entity.js';

@Entity({ name: 'moderation_decisions' })
@Index('IDX_moderation_decisions_target', ['targetType', 'targetId', 'createdAt'])
@Index('IDX_moderation_decisions_moderator', ['moderatorId', 'createdAt'])
export class ModerationDecisionEntity extends BaseEntity {
  @Column({ name: 'target_type', type: 'varchar', length: 32 })
  public targetType!: ModerationTargetType;

  @Column({ name: 'target_id', type: 'integer' })
  public targetId!: number;

  @Column({ name: 'moderator_id', type: 'integer' })
  public moderatorId!: number;

  @Column({ name: 'action', type: 'varchar', length: 32 })
  public action!: ModerationDecisionAction;

  @Column({ name: 'previous_status', type: 'varchar', length: 32 })
  public previousStatus!: CommunityPostStatus;

  @Column({ name: 'next_status', type: 'varchar', length: 32 })
  public nextStatus!: CommunityPostStatus;

  @Column({ name: 'reason', type: 'text', nullable: true })
  public reason!: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'moderator_id' })
  public moderator?: Relation<UserEntity>;
}
