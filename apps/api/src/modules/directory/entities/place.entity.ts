import type { PlaceCategory } from '@borsa/shared';
import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { BusinessListingEntity } from './business-listing.entity.js';

@Entity({ name: 'places' })
@Index('UQ_places_slug', ['slug'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_places_category', ['category'])
@Index('IDX_places_coords', ['latitude', 'longitude'])
@Index('IDX_places_is_published', ['isPublished'])
export class PlaceEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  public slug!: string;

  @Column({ type: 'varchar', length: 32 })
  public category!: PlaceCategory;

  @Column({ name: 'name_ro', type: 'varchar', length: 160 })
  public nameRo!: string;

  @Column({ name: 'name_en', type: 'varchar', length: 160, nullable: true })
  public nameEn!: string | null;

  @Column({ name: 'name_it', type: 'varchar', length: 160, nullable: true })
  public nameIt!: string | null;

  @Column({ name: 'description_ro', type: 'text', nullable: true })
  public descriptionRo!: string | null;

  @Column({ name: 'description_en', type: 'text', nullable: true })
  public descriptionEn!: string | null;

  @Column({ name: 'description_it', type: 'text', nullable: true })
  public descriptionIt!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  public address!: string | null;

  @Column({ type: 'double precision' })
  public latitude!: number;

  @Column({ type: 'double precision' })
  public longitude!: number;

  @Column({ name: 'elevation_meters', type: 'int', nullable: true })
  public elevationMeters!: number | null;

  @Column({ name: 'cover_media_id', type: 'integer', nullable: true })
  public coverMediaId!: number | null;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  public isPublished!: boolean;

  @OneToMany(() => BusinessListingEntity, (listing) => listing.place)
  public businesses?: Relation<BusinessListingEntity[]>;
}
