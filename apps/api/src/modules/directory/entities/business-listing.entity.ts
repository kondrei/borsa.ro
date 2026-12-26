import {
  BUSINESS_STATUS,
  type BusinessStatus,
  type BusinessType,
  type OpeningHours,
} from '@borsa/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
  VersionColumn,
} from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { BusinessClaimRequestEntity } from './business-claim-request.entity.js';
import { BusinessTranslationEntity } from './business-translation.entity.js';
import { PlaceEntity } from './place.entity.js';

@Entity({ name: 'business_listings' })
@Index('UQ_business_listings_slug', ['slug'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_business_listings_status_type', ['status', 'businessType'])
@Index('IDX_business_listings_owner_id', ['ownerId'])
@Index('IDX_business_listings_place_id', ['placeId'])
@Index('IDX_business_listings_is_featured', ['isFeatured'])
@Index('IDX_business_listings_coords', ['latitude', 'longitude'])
export class BusinessListingEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  public slug!: string;

  @Column({ type: 'varchar', length: 32, default: BUSINESS_STATUS.DRAFT })
  public status!: BusinessStatus;

  @Column({ name: 'business_type', type: 'varchar', length: 32 })
  public businessType!: BusinessType;

  @Column({ name: 'owner_id', type: 'integer', nullable: true })
  public ownerId!: number | null;

  @Column({ name: 'place_id', type: 'integer', nullable: true })
  public placeId!: number | null;

  @Column({ name: 'cover_media_id', type: 'integer', nullable: true })
  public coverMediaId!: number | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  public phone!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  public email!: string | null;

  @Column({ name: 'website_url', type: 'varchar', length: 512, nullable: true })
  public websiteUrl!: string | null;

  @Column({ type: 'varchar', length: 255 })
  public address!: string;

  @Column({ type: 'double precision', nullable: true })
  public latitude!: number | null;

  @Column({ type: 'double precision', nullable: true })
  public longitude!: number | null;

  @Column({ name: 'opening_hours', type: 'jsonb', nullable: true })
  public openingHours!: OpeningHours | null;

  @Column({ name: 'price_tier', type: 'smallint', nullable: true })
  public priceTier!: number | null;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  public isFeatured!: boolean;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  public isVerified!: boolean;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  public publishedAt!: Date | null;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  public archivedAt!: Date | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => PlaceEntity, (place) => place.businesses, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'place_id' })
  public place?: Relation<PlaceEntity | null>;

  @OneToMany(() => BusinessTranslationEntity, (translation) => translation.businessListing)
  public translations?: Relation<BusinessTranslationEntity[]>;

  @OneToMany(() => BusinessClaimRequestEntity, (claim) => claim.businessListing)
  public claimRequests?: Relation<BusinessClaimRequestEntity[]>;
}
