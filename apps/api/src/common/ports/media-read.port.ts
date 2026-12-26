import type { AllowedMediaMimeType, MediaAssetStatus } from '@borsa/shared';

export const MEDIA_READ_PORT = Symbol('MEDIA_READ_PORT');

export interface MediaAssetSummary {
  readonly id: string;
  readonly ownerId: string;
  readonly mimeType: AllowedMediaMimeType;
  readonly publicUrl: string;
  readonly status: MediaAssetStatus;
}

export interface MediaReadPort {
  findById(mediaId: string): Promise<MediaAssetSummary | null>;
  existsById(mediaId: string): Promise<boolean>;
}
