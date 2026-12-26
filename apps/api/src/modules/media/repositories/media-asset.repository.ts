import {
  MEDIA_ASSET_STATUS,
  type AllowedMediaMimeType,
  type MediaAssetStatus,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { MediaAssetEntity } from '../entities/media-asset.entity.js';

export interface CreateMediaAssetInput {
  readonly ownerId: number;
  readonly storageKey: string;
  readonly bucket: string;
  readonly originalFilename: string;
  readonly mimeType: AllowedMediaMimeType;
  readonly sizeBytes: number;
  readonly altText: string | null;
  readonly publicUrl: string;
  readonly status?: MediaAssetStatus;
}

@Injectable()
export class MediaAssetRepository {
  public constructor(
    @InjectRepository(MediaAssetEntity)
    private readonly repository: Repository<MediaAssetEntity>,
  ) {}

  private repo(manager?: EntityManager): Repository<MediaAssetEntity> {
    return manager ? manager.getRepository(MediaAssetEntity) : this.repository;
  }

  public findById(id: number, manager?: EntityManager): Promise<MediaAssetEntity | null> {
    return this.repo(manager).findOneBy({ id });
  }

  public existsById(id: number, manager?: EntityManager): Promise<boolean> {
    return this.repo(manager).existsBy({ id });
  }

  public createAndSave(
    input: CreateMediaAssetInput,
    manager?: EntityManager,
  ): Promise<MediaAssetEntity> {
    const repository = this.repo(manager);
    const entity = repository.create({
      ownerId: input.ownerId,
      storageKey: input.storageKey,
      bucket: input.bucket,
      originalFilename: input.originalFilename,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      width: null,
      height: null,
      altText: input.altText,
      publicUrl: input.publicUrl,
      status: input.status ?? MEDIA_ASSET_STATUS.PENDING,
      confirmedAt: null,
    });
    return repository.save(entity);
  }

  public save(entity: MediaAssetEntity, manager?: EntityManager): Promise<MediaAssetEntity> {
    return this.repo(manager).save(entity);
  }

  public async softDeleteById(id: number, manager?: EntityManager): Promise<void> {
    await this.repo(manager).softDelete({ id });
  }
}
