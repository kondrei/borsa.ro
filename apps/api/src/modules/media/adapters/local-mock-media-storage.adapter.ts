import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  CreatePresignedUploadInput,
  MediaStoragePort,
  PresignedUploadResult,
} from '../../../common/ports/media-storage.port.js';
import { AppConfigService } from '../../../core/config/app-config.service.js';

function stripTrailingSlash(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

@Injectable()
export class LocalMockMediaStorageAdapter implements MediaStoragePort {
  public constructor(private readonly config: AppConfigService) {}

  public createPresignedUpload(input: CreatePresignedUploadInput): Promise<PresignedUploadResult> {
    const expiresAt = new Date(Date.now() + input.expiresInSeconds * 1000);
    const expiresEpoch = Math.floor(expiresAt.getTime() / 1000);

    const payload = [
      input.bucket,
      input.storageKey,
      input.mimeType,
      String(input.sizeBytes),
      String(expiresEpoch),
    ].join(':');

    const signature = createHmac('sha256', this.config.jwtAccessSecret)
      .update(payload)
      .digest('hex');

    const uploadBase = stripTrailingSlash(this.config.mediaUploadBaseUrl);
    const publicBase = stripTrailingSlash(this.config.mediaPublicBaseUrl);
    const encodedKey = input.storageKey
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');

    const uploadUrl = `${uploadBase}/${encodeURIComponent(input.bucket)}/${encodedKey}?expires=${expiresEpoch}&signature=${signature}`;
    const publicUrl = `${publicBase}/${encodedKey}`;

    return Promise.resolve({
      uploadUrl,
      method: 'PUT',
      headers: {
        'content-type': input.mimeType,
        'content-length': String(input.sizeBytes),
      },
      expiresAt,
      publicUrl,
    });
  }

  public deleteObject(_bucket: string, _storageKey: string): Promise<void> {
    return Promise.resolve();
  }
}
