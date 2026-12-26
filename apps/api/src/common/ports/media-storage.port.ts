export const MEDIA_STORAGE_PORT = Symbol('MEDIA_STORAGE_PORT');

export interface CreatePresignedUploadInput {
  readonly storageKey: string;
  readonly bucket: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly expiresInSeconds: number;
}

export interface PresignedUploadResult {
  readonly uploadUrl: string;
  readonly method: 'PUT';
  readonly headers: Readonly<Record<string, string>>;
  readonly expiresAt: Date;
  readonly publicUrl: string;
}

export interface MediaStoragePort {
  createPresignedUpload(input: CreatePresignedUploadInput): Promise<PresignedUploadResult>;
  deleteObject(bucket: string, storageKey: string): Promise<void>;
}
