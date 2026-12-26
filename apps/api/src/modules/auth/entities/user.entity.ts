import { USER_ROLE, USER_STATUS, type UserRole, type UserStatus } from '@borsa/shared';
import { Column, Entity, Index, OneToMany, type Relation, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { OAuthAccountEntity } from './oauth-account.entity.js';
import { UserSessionEntity } from './user-session.entity.js';

@Entity({ name: 'users' })
@Index('UQ_users_email', ['email'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_users_role', ['role'])
@Index('IDX_users_status', ['status'])
export class UserEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 320 })
  public email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, nullable: true })
  public passwordHash!: string | null;

  @Column({ name: 'display_name', type: 'varchar', length: 80 })
  public displayName!: string;

  @Column({ type: 'varchar', length: 32, default: USER_ROLE.MEMBER })
  public role!: UserRole;

  @Column({ type: 'varchar', length: 32, default: USER_STATUS.ACTIVE })
  public status!: UserStatus;

  @Column({ name: 'email_verified_at', type: 'timestamptz', nullable: true })
  public emailVerifiedAt!: Date | null;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  public lastLoginAt!: Date | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @OneToMany(() => UserSessionEntity, (session) => session.user)
  public sessions?: Relation<UserSessionEntity[]>;

  @OneToMany(() => OAuthAccountEntity, (account) => account.user)
  public oauthAccounts?: Relation<OAuthAccountEntity[]>;
}
