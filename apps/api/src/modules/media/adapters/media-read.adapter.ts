import { Injectable } from '@nestjs/common';
import type { MediaAssetSummary, MediaReadPort } from '../../../common/ports/media-read.port.js';
import { MediaAssetRepository } from '../repositories/media-asset.repository.js';

@Injectable()
export class MediaReadAdapter implements MediaReadPort {
  public constructor(private readonly mediaAssetRepository: MediaAssetRepository) {}

  public async findById(mediaId: number): Promise<MediaAssetSummary | null> {
    const asset = await this.mediaAssetRepository.findById(mediaId);
    if (!asset) {
      return null;
    }

    return {
      id: asset.id,
      ownerId: asset.ownerId,
      mimeType: asset.mimeType,
      publicUrl: asset.publicUrl,
      status: asset.status,
    };
  }

  public existsById(mediaId: number): Promise<boolean> {
    return this.mediaAssetRepository.existsById(mediaId);
  }
}
