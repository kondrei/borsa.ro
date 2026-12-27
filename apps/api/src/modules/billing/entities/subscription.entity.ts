import {
  SUBSCRIPTION_STATUS,
  type BillingCustomerDetails,
  type PaymentProvider,
  type SubscriptionStatus,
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
import { BusinessListingEntity } from '../../directory/entities/business-listing.entity.js';
import { PlanEntity } from './plan.entity.js';

@Entity({ name: 'subscriptions' })
@Index('UQ_subscriptions_provider_external', ['provider', 'providerSubscriptionId'], {
  unique: true,
  where: '"provider_subscription_id" IS NOT NULL AND "deleted_at" IS NULL',
})
@Index('IDX_subscriptions_user_status', ['userId', 'status'])
@Index('IDX_subscriptions_status_period_end', ['status', 'currentPeriodEnd'])
export class SubscriptionEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'integer' })
  public userId!: number;

  @Column({ name: 'plan_id', type: 'integer' })
  public planId!: number;

  @Column({ name: 'business_listing_id', type: 'integer', nullable: true })
  public businessListingId!: number | null;

  @Column({ name: 'provider', type: 'varchar', length: 32 })
  public provider!: PaymentProvider;

  @Column({ name: 'provider_customer_id', type: 'varchar', length: 128, nullable: true })
  public providerCustomerId!: string | null;

  @Column({ name: 'provider_subscription_id', type: 'varchar', length: 128, nullable: true })
  public providerSubscriptionId!: string | null;

  @Column({ name: 'checkout_url', type: 'varchar', length: 512, nullable: true })
  public checkoutUrl!: string | null;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 32,
    default: SUBSCRIPTION_STATUS.PENDING,
  })
  public status!: SubscriptionStatus;

  @Column({ name: 'current_period_start', type: 'timestamptz', nullable: true })
  public currentPeriodStart!: Date | null;

  @Column({ name: 'current_period_end', type: 'timestamptz', nullable: true })
  public currentPeriodEnd!: Date | null;

  @Column({ name: 'cancel_at_period_end', type: 'boolean', default: false })
  public cancelAtPeriodEnd!: boolean;

  @Column({ name: 'canceled_at', type: 'timestamptz', nullable: true })
  public canceledAt!: Date | null;

  @Column({ name: 'billing_details', type: 'jsonb', nullable: true })
  public billingDetails!: BillingCustomerDetails | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  public user?: Relation<UserEntity>;

  @ManyToOne(() => PlanEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'plan_id' })
  public plan?: Relation<PlanEntity>;

  @ManyToOne(() => BusinessListingEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'business_listing_id' })
  public businessListing?: Relation<BusinessListingEntity> | null;
}
