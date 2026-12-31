import {
  ConfirmMediaUploadRequestSchema,
  CreatePresignedUploadRequestSchema,
  DeleteMediaAssetResponseSchema,
  IdParamSchema,
  MediaAssetResponseSchema,
  PresignedUploadResponseSchema,
  type ConfirmMediaUploadRequest,
  type CreatePresignedUploadRequest,
  type DeleteMediaAssetResponse,
  type MediaAssetResponse,
  type PresignedUploadResponse,
} from '@borsa/shared';
import { apiFetch } from './client';

function resolveBffOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
}

const FORBIDDEN_BROWSER_HEADERS = new Set(['content-length', 'host', 'connection', 'origin']);

export interface DirectUploadOptions {
  readonly onProgress?: ((percent: number) => void) | undefined;
  readonly signal?: AbortSignal | undefined;
}

export class DirectUploadError extends Error {
  public readonly code: 'aborted' | 'network' | 'http_error';
  public readonly status?: number | undefined;

  public constructor(code: 'aborted' | 'network' | 'http_error', message: string, status?: number) {
    super(message);
    this.name = 'DirectUploadError';
    this.code = code;
    this.status = status;
  }
}

export async function requestPresignedUpload(
  payload: CreatePresignedUploadRequest,
): Promise<PresignedUploadResponse> {
  const validated = CreatePresignedUploadRequestSchema.parse(payload);
  const result = await apiFetch<PresignedUploadResponse>('/api/media/presign', {
    method: 'POST',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: PresignedUploadResponseSchema,
  });
  return result.data;
}

/**
 * Uploads binary file bytes DIRECTLY from the browser to the presigned S3/R2/local URL.
 * Never proxies binary bytes through Next.js Route Handlers or Server Actions.
 */
export function uploadFileDirectlyToPresignedUrl(
  file: File,
  presigned: Pick<PresignedUploadResponse, 'uploadUrl' | 'method' | 'headers'>,
  options: DirectUploadOptions = {},
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new DirectUploadError('aborted', 'Upload cancelled.'));
      return;
    }

    const xhr = new XMLHttpRequest();

    const handleAbortSignal = (): void => {
      xhr.abort();
    };

    if (options.signal) {
      options.signal.addEventListener('abort', handleAbortSignal, { once: true });
    }

    const cleanup = (): void => {
      if (options.signal) {
        options.signal.removeEventListener('abort', handleAbortSignal);
      }
    };

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)));
        options.onProgress?.(percent);
      }
    });

    xhr.addEventListener('load', () => {
      cleanup();
      if (xhr.status >= 200 && xhr.status < 300) {
        options.onProgress?.(100);
        resolve();
        return;
      }
      reject(
        new DirectUploadError(
          'http_error',
          `Storage rejected upload with HTTP ${xhr.status}.`,
          xhr.status,
        ),
      );
    });

    xhr.addEventListener('error', () => {
      cleanup();
      reject(new DirectUploadError('network', 'Direct storage upload failed (network or CORS).'));
    });

    xhr.addEventListener('abort', () => {
      cleanup();
      reject(new DirectUploadError('aborted', 'Upload cancelled.'));
    });

    xhr.open(presigned.method, presigned.uploadUrl, true);

    for (const [headerName, headerValue] of Object.entries(presigned.headers)) {
      if (!FORBIDDEN_BROWSER_HEADERS.has(headerName.toLowerCase())) {
        xhr.setRequestHeader(headerName, headerValue);
      }
    }

    xhr.send(file);
  });
}

export async function confirmMediaUpload(
  id: number,
  payload: ConfirmMediaUploadRequest = {},
): Promise<MediaAssetResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const validated = ConfirmMediaUploadRequestSchema.parse(payload);
  const result = await apiFetch<MediaAssetResponse>(`/api/media/${parsedId.id}/confirm`, {
    method: 'POST',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    body: validated,
    schema: MediaAssetResponseSchema,
  });
  return result.data;
}

export async function fetchMediaAssetById(id: number): Promise<MediaAssetResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const result = await apiFetch<MediaAssetResponse>(`/api/media/${parsedId.id}`, {
    method: 'GET',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    schema: MediaAssetResponseSchema,
  });
  return result.data;
}

export async function deleteMediaAsset(id: number): Promise<DeleteMediaAssetResponse> {
  const parsedId = IdParamSchema.parse({ id });
  const result = await apiFetch<DeleteMediaAssetResponse>(`/api/media/${parsedId.id}`, {
    method: 'DELETE',
    baseUrl: resolveBffOrigin(),
    cache: 'no-store',
    schema: DeleteMediaAssetResponseSchema,
  });
  return result.data;
}
