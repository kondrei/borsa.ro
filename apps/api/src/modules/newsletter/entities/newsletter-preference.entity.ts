import type { NewsletterTopic } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { SubscriberEntity } from './subscriber.entity.js';

@Entity({ name: 'newsletter_preferences' })
@Index('UQ_newsletter_preferences_subscriber_topic', ['subscriberId', 'topic'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('IDX_newsletter_preferences_topic_enabled', ['topic', 'enabled'])
export class NewsletterPreferenceEntity extends BaseEntity {
  @Column({ name: 'subscriber_id', type: 'integer' })
  public subscriberId!: number;

  @Column({ type: 'varchar', length: 32 })
  public topic!: NewsletterTopic;

  @Column({ type: 'boolean', default: true })
  public enabled!: boolean;

  @ManyToOne(() => SubscriberEntity, (subscriber) => subscriber.preferences, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'subscriber_id' })
  public subscriber?: Relation<SubscriberEntity>;
}
