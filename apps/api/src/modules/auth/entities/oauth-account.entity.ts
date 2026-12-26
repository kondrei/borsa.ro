import type { OAuthProvider } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { UserEntity } from './user.entity.js';

@Entity({ name: 'oauth_accounts' })
@Index('UQ_oauth_accounts_provider_subject', ['provider', 'providerUserId'], { unique: true })
@Index('UQ_oauth_accounts_user_provider', ['userId', 'provider'], { unique: true })
@Index('IDX_oauth_accounts_user_id', ['userId'])
export class OAuthAccountEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'integer' })
  public userId!: number;

  @Column({ type: 'varchar', length: 32 })
  public provider!: OAuthProvider;

  @Column({ name: 'provider_user_id', type: 'varchar', length: 255 })
  public providerUserId!: string;

  @Column({ name: 'provider_email', type: 'varchar', length: 320, nullable: true })
  public providerEmail!: string | null;

  @ManyToOne(() => UserEntity, (user) => user.oauthAccounts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  public user?: Relation<UserEntity>;
}
