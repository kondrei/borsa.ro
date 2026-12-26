import {
  MEDIA_ASSET_STATUS,
  type AllowedMediaMimeType,
  type MediaAssetStatus,
} from '@borsa/shared';
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';

@Entity({ name: 'media_assets' })
@Index('UQ_media_assets_storage_key', ['storageKey'], { unique: true })
@Index('IDX_media_assets_owner_id', ['ownerId'])
@Index('IDX_media_assets_status', ['status'])
export class MediaAssetEntity extends BaseEntity {
  @Column({ name: 'owner_id', type: 'integer' })
  public ownerId!: number;

  @Column({ name: 'storage_key', type: 'varchar', length: 512 })
  public storageKey!: string;

  @Column({ type: 'varchar', length: 128 })
  public bucket!: string;

  @Column({ name: 'original_filename', type: 'varchar', length: 255 })
  public originalFilename!: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 128 })
  public mimeType!: AllowedMediaMimeType;

  @Column({ name: 'size_bytes', type: 'int' })
  public sizeBytes!: number;

  @Column({ type: 'int', nullable: true })
  public width!: number | null;

  @Column({ type: 'int', nullable: true })
  public height!: number | null;

  @Column({ name: 'alt_text', type: 'varchar', length: 300, nullable: true })
  public altText!: string | null;

  @Column({ name: 'public_url', type: 'varchar', length: 1024 })
  public publicUrl!: string;

  @Column({ type: 'varchar', length: 32, default: MEDIA_ASSET_STATUS.PENDING })
  public status!: MediaAssetStatus;

  @Column({ name: 'confirmed_at', type: 'timestamptz', nullable: true })
  public confirmedAt!: Date | null;
}
