import {
  BILLING_CURRENCY,
  type BillingCurrency,
  type BillingInterval,
  type PlanFeatures,
  type PlanTarget,
  type ProviderPriceIds,
} from '@borsa/shared';
import { Column, Entity, Index, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';

@Entity({ name: 'plans' })
@Index('UQ_plans_code_active', ['code'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('IDX_plans_target_active', ['target', 'isActive'])
export class PlanEntity extends BaseEntity {
  @Column({ name: 'code', type: 'varchar', length: 64 })
  public code!: string;

  @Column({ name: 'name', type: 'varchar', length: 120 })
  public name!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  public description!: string | null;

  @Column({ name: 'target', type: 'varchar', length: 32 })
  public target!: PlanTarget;

  @Column({ name: 'interval', type: 'varchar', length: 16 })
  public interval!: BillingInterval;

  @Column({ name: 'amount_minor', type: 'integer' })
  public amountMinor!: number;

  @Column({
    name: 'currency',
    type: 'varchar',
    length: 3,
    default: BILLING_CURRENCY.RON,
  })
  public currency!: BillingCurrency;

  @Column({ name: 'vat_rate_bps', type: 'integer', default: 1900 })
  public vatRateBps!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  public isActive!: boolean;

  @Column({ name: 'provider_price_ids', type: 'jsonb', default: () => "'{}'::jsonb" })
  public providerPriceIds!: ProviderPriceIds;

  @Column({ name: 'features', type: 'jsonb', default: () => "'{}'::jsonb" })
  public features!: PlanFeatures;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;
}
