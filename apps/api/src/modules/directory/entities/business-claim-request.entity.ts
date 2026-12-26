import { BUSINESS_CLAIM_STATUS, type BusinessClaimStatus } from '@borsa/shared';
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
import { BusinessListingEntity } from './business-listing.entity.js';

@Entity({ name: 'business_claim_requests' })
@Index(
  'UQ_business_claim_requests_pending_listing_user',
  ['businessListingId', 'claimantUserId'],
  {
    unique: true,
    where: "status = 'pending' AND \"deleted_at\" IS NULL",
  },
)
@Index('IDX_business_claim_requests_status', ['status'])
@Index('IDX_business_claim_requests_listing_id', ['businessListingId'])
@Index('IDX_business_claim_requests_claimant_user_id', ['claimantUserId'])
export class BusinessClaimRequestEntity extends BaseEntity {
  @Column({ name: 'business_listing_id', type: 'integer' })
  public businessListingId!: number;

  @Column({ name: 'claimant_user_id', type: 'integer' })
  public claimantUserId!: number;

  @Column({ type: 'varchar', length: 32, default: BUSINESS_CLAIM_STATUS.PENDING })
  public status!: BusinessClaimStatus;

  @Column({ name: 'evidence_note', type: 'text' })
  public evidenceNote!: string;

  @Column({ name: 'evidence_media_id', type: 'integer', nullable: true })
  public evidenceMediaId!: number | null;

  @Column({ name: 'reviewed_by_user_id', type: 'integer', nullable: true })
  public reviewedByUserId!: number | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  public reviewedAt!: Date | null;

  @Column({ name: 'review_note', type: 'varchar', length: 500, nullable: true })
  public reviewNote!: string | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => BusinessListingEntity, (listing) => listing.claimRequests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'business_listing_id' })
  public businessListing?: Relation<BusinessListingEntity>;
}
