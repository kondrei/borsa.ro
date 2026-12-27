import {
  COMMUNITY_POST_STATUS,
  type CommunityPostKind,
  type CommunityPostStatus,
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
import { MediaAssetEntity } from '../../media/entities/media-asset.entity.js';

export interface MemorialConsentRecord {
  readonly familyContactName: string;
  readonly familyRelationship: string;
  readonly familyContactPhone: string | null;
  readonly consentConfirmed: true;
  readonly notes: string | null;
  readonly recordedAt: string;
}

@Entity({ name: 'community_posts' })
@Index('IDX_community_posts_author_kind_created', ['authorId', 'kind', 'createdAt'], {
  where: '"deleted_at" IS NULL',
})
@Index('IDX_community_posts_status_kind_published', ['status', 'kind', 'publishedAt'])
@Index('IDX_community_posts_status_created', ['status', 'createdAt'])
export class CommunityPostEntity extends BaseEntity {
  @Column({ name: 'author_id', type: 'integer' })
  public authorId!: number;

  @Column({ name: 'kind', type: 'varchar', length: 32 })
  public kind!: CommunityPostKind;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 32,
    default: COMMUNITY_POST_STATUS.DRAFT,
  })
  public status!: CommunityPostStatus;

  @Column({ name: 'title', type: 'varchar', length: 200 })
  public title!: string;

  @Column({ name: 'body', type: 'text' })
  public body!: string;

  @Column({ name: 'price_ron', type: 'integer', nullable: true })
  public priceRon!: number | null;

  @Column({ name: 'location_label', type: 'varchar', length: 160, nullable: true })
  public locationLabel!: string | null;

  @Column({ name: 'media_asset_id', type: 'integer', nullable: true })
  public mediaAssetId!: number | null;

  @Column({ name: 'contact_name', type: 'varchar', length: 120, nullable: true })
  public contactName!: string | null;

  @Column({ name: 'contact_phone', type: 'varchar', length: 32, nullable: true })
  public contactPhone!: string | null;

  @Column({ name: 'contact_email', type: 'varchar', length: 255, nullable: true })
  public contactEmail!: string | null;

  @Column({ name: 'memorial_consent', type: 'jsonb', nullable: true })
  public memorialConsent!: MemorialConsentRecord | null;

  @Column({ name: 'submitted_at', type: 'timestamptz', nullable: true })
  public submittedAt!: Date | null;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  public publishedAt!: Date | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'author_id' })
  public author?: Relation<UserEntity>;

  @ManyToOne(() => MediaAssetEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'media_asset_id' })
  public mediaAsset?: Relation<MediaAssetEntity> | null;
}
