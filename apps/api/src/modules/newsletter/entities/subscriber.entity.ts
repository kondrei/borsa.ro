import type { ContentLocale, NewsletterConsentSource, SubscriberStatus } from '@borsa/shared';
import { Column, Entity, Index, OneToMany, type Relation, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { NewsletterPreferenceEntity } from './newsletter-preference.entity.js';

@Entity({ name: 'subscribers' })
@Index('UQ_subscribers_email', ['email'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('UQ_subscribers_unsubscribe_token_hash', ['unsubscribeTokenHash'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('IDX_subscribers_status', ['status'])
@Index('IDX_subscribers_confirm_token_hash', ['confirmTokenHash'])
export class SubscriberEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 320 })
  public email!: string;

  @Column({ type: 'varchar', length: 8, default: 'ro' })
  public locale!: ContentLocale;

  @Column({ type: 'varchar', length: 32, default: 'pending_confirmation' })
  public status!: SubscriberStatus;

  @Column({ name: 'consent_source', type: 'varchar', length: 64 })
  public consentSource!: NewsletterConsentSource;

  @Column({ name: 'consent_given_at', type: 'timestamptz' })
  public consentGivenAt!: Date;

  @Column({ name: 'confirmed_at', type: 'timestamptz', nullable: true })
  public confirmedAt!: Date | null;

  @Column({ name: 'unsubscribed_at', type: 'timestamptz', nullable: true })
  public unsubscribedAt!: Date | null;

  @Column({ name: 'confirm_token_hash', type: 'varchar', length: 128, nullable: true })
  public confirmTokenHash!: string | null;

  @Column({ name: 'confirm_token_expires_at', type: 'timestamptz', nullable: true })
  public confirmTokenExpiresAt!: Date | null;

  @Column({ name: 'unsubscribe_token_hash', type: 'varchar', length: 128 })
  public unsubscribeTokenHash!: string;

  @VersionColumn()
  public version!: number;

  @OneToMany(() => NewsletterPreferenceEntity, (preference) => preference.subscriber)
  public preferences?: Relation<NewsletterPreferenceEntity[]>;
}
