import type { UserActionTokenPurpose } from '@borsa/shared';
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
import { UserEntity } from './user.entity.js';

@Entity({ name: 'user_action_tokens' })
@Index('UQ_user_action_tokens_token_hash', ['tokenHash'], { unique: true })
@Index('IDX_user_action_tokens_user_purpose', ['userId', 'purpose'])
@Index('IDX_user_action_tokens_active', ['userId', 'purpose', 'expiresAt'], {
  where: '"used_at" IS NULL AND "revoked_at" IS NULL AND "deleted_at" IS NULL',
})
export class UserActionTokenEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'integer' })
  public userId!: number;

  @Column({ type: 'varchar', length: 32 })
  public purpose!: UserActionTokenPurpose;

  @Column({ name: 'token_hash', type: 'varchar', length: 128 })
  public tokenHash!: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  public expiresAt!: Date;

  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  public usedAt!: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  public revokedAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  public metadata!: Record<string, unknown> | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  public user?: Relation<UserEntity>;
}
