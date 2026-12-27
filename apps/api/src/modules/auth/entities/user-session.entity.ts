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

export type SessionRevocationReason =
  | 'rotated'
  | 'logout'
  | 'logout_all'
  | 'reuse_detected'
  | 'revoked'
  | 'password_changed'
  | 'password_reset'
  | 'account_suspended';

@Entity({ name: 'user_sessions' })
@Index('UQ_user_sessions_token_hash', ['tokenHash'], { unique: true })
@Index('IDX_user_sessions_user_id', ['userId'])
@Index('IDX_user_sessions_family_id', ['familyId'])
@Index('IDX_user_sessions_active_user', ['userId', 'expiresAt'], {
  where: '"revoked_at" IS NULL AND "deleted_at" IS NULL',
})
export class UserSessionEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'integer' })
  public userId!: number;

  @Column({ name: 'family_id', type: 'uuid' })
  public familyId!: string;

  @Column({ name: 'token_hash', type: 'varchar', length: 128 })
  public tokenHash!: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  public expiresAt!: Date;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  public revokedAt!: Date | null;

  @Column({ name: 'revoked_reason', type: 'varchar', length: 64, nullable: true })
  public revokedReason!: SessionRevocationReason | null;

  @Column({ name: 'replaced_by_session_id', type: 'integer', nullable: true })
  public replacedBySessionId!: number | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  public ipAddress!: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 512, nullable: true })
  public userAgent!: string | null;

  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true })
  public lastUsedAt!: Date | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => UserEntity, (user) => user.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  public user?: Relation<UserEntity>;
}
