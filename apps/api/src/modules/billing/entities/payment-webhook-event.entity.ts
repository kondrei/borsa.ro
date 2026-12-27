import { WEBHOOK_EVENT_STATUS, type PaymentProvider, type WebhookEventStatus } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { SubscriptionEntity } from './subscription.entity.js';

@Entity({ name: 'payment_webhook_events' })
@Index('UQ_payment_webhook_events_provider_event_id', ['provider', 'providerEventId'], {
  unique: true,
})
@Index('IDX_payment_webhook_events_status_created', ['status', 'createdAt'])
export class PaymentWebhookEventEntity extends BaseEntity {
  @Column({ name: 'provider', type: 'varchar', length: 32 })
  public provider!: PaymentProvider;

  @Column({ name: 'provider_event_id', type: 'varchar', length: 128 })
  public providerEventId!: string;

  @Column({ name: 'event_type', type: 'varchar', length: 80 })
  public eventType!: string;

  @Column({ name: 'signature_verified', type: 'boolean', default: false })
  public signatureVerified!: boolean;

  @Column({ name: 'payload_hash', type: 'varchar', length: 64 })
  public payloadHash!: string;

  @Column({ name: 'payload', type: 'jsonb' })
  public payload!: Record<string, unknown>;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 32,
    default: WEBHOOK_EVENT_STATUS.RECEIVED,
  })
  public status!: WebhookEventStatus;

  @Column({ name: 'subscription_id', type: 'integer', nullable: true })
  public subscriptionId!: number | null;

  @Column({ name: 'processed_at', type: 'timestamptz', nullable: true })
  public processedAt!: Date | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  public errorMessage!: string | null;

  @ManyToOne(() => SubscriptionEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'subscription_id' })
  public subscription?: Relation<SubscriptionEntity> | null;
}
