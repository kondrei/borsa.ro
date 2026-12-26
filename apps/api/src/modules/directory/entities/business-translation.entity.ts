import type { ContentLocale } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { BusinessListingEntity } from './business-listing.entity.js';

@Entity({ name: 'business_translations' })
@Index('UQ_business_translations_listing_locale', ['businessListingId', 'locale'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('IDX_business_translations_locale', ['locale'])
export class BusinessTranslationEntity extends BaseEntity {
  @Column({ name: 'business_listing_id', type: 'integer' })
  public businessListingId!: number;

  @Column({ type: 'varchar', length: 8 })
  public locale!: ContentLocale;

  @Column({ type: 'varchar', length: 200 })
  public name!: string;

  @Column({ name: 'short_description', type: 'varchar', length: 500, nullable: true })
  public shortDescription!: string | null;

  @Column({ type: 'text' })
  public description!: string;

  @Column({ name: 'seo_title', type: 'varchar', length: 160, nullable: true })
  public seoTitle!: string | null;

  @Column({ name: 'seo_description', type: 'varchar', length: 320, nullable: true })
  public seoDescription!: string | null;

  @ManyToOne(() => BusinessListingEntity, (listing) => listing.translations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'business_listing_id' })
  public businessListing?: Relation<BusinessListingEntity>;
}
