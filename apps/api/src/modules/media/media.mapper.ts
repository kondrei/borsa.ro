import { Injectable } from '@nestjs/common';
import type { MediaAssetEntity } from './entities/media-asset.entity.js';
import type { MediaAssetResponse } from './media.dto.js';

@Injectable()
export class MediaMapper {
  public toResponse(entity: MediaAssetEntity): MediaAssetResponse {
    return {
      id: entity.id,
      ownerId: entity.ownerId,
      storageKey: entity.storageKey,
      bucket: entity.bucket,
      originalFilename: entity.originalFilename,
      mimeType: entity.mimeType,
      sizeBytes: entity.sizeBytes,
      width: entity.width,
      height: entity.height,
      altText: entity.altText,
      publicUrl: entity.publicUrl,
      status: entity.status,
      confirmedAt: entity.confirmedAt ? entity.confirmedAt.toISOString() : null,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }
}
