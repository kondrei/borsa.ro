import type { AllowedMediaMimeType, MediaAssetStatus } from '@borsa/shared';

export const MEDIA_READ_PORT = Symbol('MEDIA_READ_PORT');

export interface MediaAssetSummary {
  readonly id: number;
  readonly ownerId: number;
  readonly mimeType: AllowedMediaMimeType;
  readonly publicUrl: string;
  readonly status: MediaAssetStatus;
}

export interface MediaReadPort {
  findById(mediaId: number): Promise<MediaAssetSummary | null>;
  existsById(mediaId: number): Promise<boolean>;
}
