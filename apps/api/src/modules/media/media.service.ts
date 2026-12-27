import { randomUUID } from 'node:crypto';
import { MEDIA_ASSET_STATUS, MEDIA_MIME_TYPE } from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import {
  MEDIA_STORAGE_PORT,
  type MediaStoragePort,
} from '../../common/ports/media-storage.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import type {
  ConfirmMediaUploadRequest,
  CreatePresignedUploadRequest,
  DeleteMediaAssetResponse,
  MediaAssetResponse,
  PresignedUploadResponse,
} from './media.dto.js';
import { MediaMapper } from './media.mapper.js';
import { MediaAssetRepository } from './repositories/media-asset.repository.js';

const MIME_TO_EXTENSION: Readonly<Record<string, string>> = {
  [MEDIA_MIME_TYPE.JPEG]: 'jpg',
  [MEDIA_MIME_TYPE.PNG]: 'png',
  [MEDIA_MIME_TYPE.WEBP]: 'webp',
  [MEDIA_MIME_TYPE.AVIF]: 'avif',
  [MEDIA_MIME_TYPE.PDF]: 'pdf',
};

@Injectable()
export class MediaService {
  public constructor(
    private readonly mediaAssetRepository: MediaAssetRepository,
    private readonly mapper: MediaMapper,
    private readonly config: AppConfigService,
    @Inject(MEDIA_STORAGE_PORT) private readonly storagePort: MediaStoragePort,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async createPresignedUpload(
    user: AuthenticatedUser,
    input: CreatePresignedUploadRequest,
  ): Promise<PresignedUploadResponse> {
    if (input.sizeBytes > this.config.mediaMaxUploadBytes) {
      throw new BadRequestException(
        `File size exceeds maximum allowed limit of ${this.config.mediaMaxUploadBytes} bytes.`,
      );
    }

    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const extension = MIME_TO_EXTENSION[input.mimeType] ?? 'bin';
    const storageKey = `uploads/${year}/${month}/${user.id}/${randomUUID()}.${extension}`;
    const bucket = this.config.mediaBucket;

    const presigned = await this.storagePort.createPresignedUpload({
      storageKey,
      bucket,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      expiresInSeconds: this.config.mediaPresignTtlSeconds,
    });

    const asset = await this.mediaAssetRepository.createAndSave({
      ownerId: user.id,
      storageKey,
      bucket,
      originalFilename: input.filename,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      altText: input.altText ?? null,
      publicUrl: presigned.publicUrl,
      status: MEDIA_ASSET_STATUS.PENDING,
    });

    return {
      asset: this.mapper.toResponse(asset),
      uploadUrl: presigned.uploadUrl,
      method: presigned.method,
      headers: { ...presigned.headers },
      expiresAt: presigned.expiresAt.toISOString(),
    };
  }

  public async confirmUpload(
    mediaId: number,
    input: ConfirmMediaUploadRequest,
  ): Promise<MediaAssetResponse> {
    const asset = await this.mediaAssetRepository.findById(mediaId);
    if (!asset) {
      throw new NotFoundException('Media asset not found.');
    }

    if (asset.status !== MEDIA_ASSET_STATUS.PENDING) {
      throw new ConflictException(`Media asset cannot be confirmed from status "${asset.status}".`);
    }

    asset.status = MEDIA_ASSET_STATUS.READY;
    asset.confirmedAt = new Date();
    if (input.width !== undefined) {
      asset.width = input.width;
    }
    if (input.height !== undefined) {
      asset.height = input.height;
    }
    if (input.altText !== undefined) {
      asset.altText = input.altText;
    }

    const saved = await this.mediaAssetRepository.save(asset);
    return this.mapper.toResponse(saved);
  }

  public async getById(mediaId: number): Promise<MediaAssetResponse> {
    const asset = await this.mediaAssetRepository.findById(mediaId);
    if (!asset) {
      throw new NotFoundException('Media asset not found.');
    }
    return this.mapper.toResponse(asset);
  }

  public async deleteById(
    mediaId: number,
    actor: AuthenticatedUser,
    correlationId: string | null = null,
  ): Promise<DeleteMediaAssetResponse> {
    const asset = await this.mediaAssetRepository.findById(mediaId);
    if (!asset) {
      throw new NotFoundException('Media asset not found.');
    }

    await this.mediaAssetRepository.softDeleteById(asset.id);
    await this.storagePort.deleteObject(asset.bucket, asset.storageKey);

    await this.emitAudit({
      actorId: actor.id,
      actorRole: actor.role,
      action: DOMAIN_EVENT.MEDIA_ASSET_DELETED,
      targetType: 'media_asset',
      targetId: asset.id,
      correlationId,
      metadata: {
        ownerId: asset.ownerId,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        status: asset.status,
      },
      occurredAt: new Date(),
    });

    return {
      deleted: true,
      id: asset.id,
    };
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
