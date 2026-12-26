import { z } from 'zod';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  MEDIA_ASSET_STATUS,
  MEDIA_ASSET_STATUSES,
  MEDIA_MIME_TYPE,
  MEDIA_STORAGE_PROVIDER,
  MEDIA_STORAGE_PROVIDERS,
} from './enums.js';
import { EntityIdSchema } from './id-param.schema.js';

export {
  ALLOWED_MEDIA_MIME_TYPES,
  MEDIA_ASSET_STATUS,
  MEDIA_ASSET_STATUSES,
  MEDIA_MIME_TYPE,
  MEDIA_STORAGE_PROVIDER,
  MEDIA_STORAGE_PROVIDERS,
};

export const MediaAssetStatusSchema = z.enum(MEDIA_ASSET_STATUSES);
export type MediaAssetStatus = z.infer<typeof MediaAssetStatusSchema>;

export const AllowedMediaMimeTypeSchema = z.enum(ALLOWED_MEDIA_MIME_TYPES);
export type AllowedMediaMimeType = z.infer<typeof AllowedMediaMimeTypeSchema>;

export const MediaStorageProviderSchema = z.enum(MEDIA_STORAGE_PROVIDERS);
export type MediaStorageProvider = z.infer<typeof MediaStorageProviderSchema>;

export const MAX_MEDIA_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MiB

export const CreatePresignedUploadRequestSchema = z.strictObject({
  filename: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .regex(/^[^\\/\0]+$/, 'Filename must not contain path separators'),
  mimeType: AllowedMediaMimeTypeSchema,
  sizeBytes: z.number().int().min(1).max(MAX_MEDIA_FILE_SIZE_BYTES),
  altText: z.string().trim().max(300).nullable().optional(),
});
export type CreatePresignedUploadRequest = z.infer<typeof CreatePresignedUploadRequestSchema>;

export const ConfirmMediaUploadRequestSchema = z.strictObject({
  width: z.number().int().min(1).max(20000).nullable().optional(),
  height: z.number().int().min(1).max(20000).nullable().optional(),
  altText: z.string().trim().max(300).nullable().optional(),
});
export type ConfirmMediaUploadRequest = z.infer<typeof ConfirmMediaUploadRequestSchema>;

export const MediaAssetResponseSchema = z.strictObject({
  id: EntityIdSchema,
  ownerId: EntityIdSchema,
  storageKey: z.string(),
  bucket: z.string(),
  originalFilename: z.string(),
  mimeType: AllowedMediaMimeTypeSchema,
  sizeBytes: z.number().int().min(1),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  altText: z.string().nullable(),
  publicUrl: z.string(),
  status: MediaAssetStatusSchema,
  confirmedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type MediaAssetResponse = z.infer<typeof MediaAssetResponseSchema>;

export const PresignedUploadResponseSchema = z.strictObject({
  asset: MediaAssetResponseSchema,
  uploadUrl: z.string(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
  expiresAt: z.iso.datetime(),
});
export type PresignedUploadResponse = z.infer<typeof PresignedUploadResponseSchema>;

export const DeleteMediaAssetResponseSchema = z.strictObject({
  deleted: z.literal(true),
  id: EntityIdSchema,
});
export type DeleteMediaAssetResponse = z.infer<typeof DeleteMediaAssetResponseSchema>;
