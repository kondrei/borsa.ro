'use client';

import {
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_FILE_SIZE_BYTES,
  type AllowedMediaMimeType,
  type MediaAssetResponse,
} from '@borsa/shared';
import { FileText, ImagePlus, RefreshCw, Trash2, UploadCloud, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from 'react';
import { Badge, Button, Input, ProblemBanner } from '@/components/ui';
import {
  ApiProblemError,
  DirectUploadError,
  confirmMediaUpload,
  deleteMediaAsset,
  fetchMediaAssetById,
  requestPresignedUpload,
  uploadFileDirectlyToPresignedUrl,
} from '@/lib/api';
import type { MediaUploaderLabels } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { normalizeUnknownError } from '../auth/form-errors';

export interface MediaUploaderProps {
  readonly labels: MediaUploaderLabels;
  readonly value: number | null;
  readonly onChange: (assetId: number | null, asset: MediaAssetResponse | null) => void;
  readonly allowedMimeTypes?: readonly AllowedMediaMimeType[] | undefined;
  readonly maxFileSizeBytes?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
}

type UploadPhase = 'idle' | 'presigning' | 'uploading' | 'confirming' | 'deleting';

function isAllowedMimeType(
  mimeType: string,
  allowed: readonly AllowedMediaMimeType[],
): mimeType is AllowedMediaMimeType {
  return (allowed as readonly string[]).includes(mimeType);
}

function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith('image/') || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      URL.revokeObjectURL(objectUrl);
      if (width > 0 && height > 0) {
        resolve({ width, height });
      } else {
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaUploader({
  labels,
  value,
  onChange,
  allowedMimeTypes = ALLOWED_MEDIA_MIME_TYPES,
  maxFileSizeBytes = MAX_MEDIA_FILE_SIZE_BYTES,
  disabled = false,
  className,
}: Readonly<MediaUploaderProps>): ReactNode {
  const [asset, setAsset] = useState<MediaAssetResponse | null>(null);
  const [altText, setAltText] = useState('');
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiProblemError | null>(null);
  const [retryFile, setRetryFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;

    if (value === null) {
      setAsset(null);
      return;
    }

    if (asset?.id === value) {
      return;
    }

    void fetchMediaAssetById(value)
      .then((loaded) => {
        if (active) {
          setAsset(loaded);
          setAltText(loaded.altText ?? '');
        }
      })
      .catch(() => {
        // Non-blocking: allow user to replace or remove even if metadata lookup fails
      });

    return () => {
      active = false;
    };
  }, [asset?.id, value]);

  const executeUpload = useCallback(
    async (file: File): Promise<void> => {
      setClientError(null);
      setApiError(null);

      if (!isAllowedMimeType(file.type, allowedMimeTypes)) {
        setClientError(labels.invalidTypeError);
        return;
      }

      if (file.size <= 0 || file.size > maxFileSizeBytes) {
        setClientError(labels.fileTooLargeError);
        return;
      }

      const trimmedAlt = altText.trim();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setRetryFile(file);
      setProgress(0);
      setPhase('presigning');

      try {
        const presigned = await requestPresignedUpload({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          ...(trimmedAlt.length > 0 ? { altText: trimmedAlt } : {}),
        });

        setPhase('uploading');
        await uploadFileDirectlyToPresignedUrl(file, presigned, {
          onProgress: (percent) => {
            setProgress(percent);
          },
          signal: controller.signal,
        });

        setPhase('confirming');
        const dimensions = await readImageDimensions(file);
        const confirmed = await confirmMediaUpload(presigned.asset.id, {
          ...(dimensions ? { width: dimensions.width, height: dimensions.height } : {}),
          ...(trimmedAlt.length > 0 ? { altText: trimmedAlt } : {}),
        });

        setAsset(confirmed);
        setRetryFile(null);
        setProgress(100);
        onChange(confirmed.id, confirmed);
      } catch (error: unknown) {
        if (error instanceof DirectUploadError) {
          if (error.code === 'aborted') {
            setClientError(labels.abortedError);
          } else {
            setClientError(labels.networkError);
          }
        } else {
          setApiError(normalizeUnknownError(error, labels.genericError));
        }
      } finally {
        abortControllerRef.current = null;
        setPhase('idle');
      }
    },
    [allowedMimeTypes, altText, labels, maxFileSizeBytes, onChange],
  );

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (selected) {
      void executeUpload(selected);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || phase !== 'idle') {
      return;
    }
    const dropped = event.dataTransfer.files[0];
    if (dropped) {
      void executeUpload(dropped);
    }
  };

  const handleCancelUpload = (): void => {
    abortControllerRef.current?.abort();
  };

  const handleDeleteAsset = async (): Promise<void> => {
    const targetId = asset?.id ?? value;
    if (targetId === null) {
      return;
    }

    setClientError(null);
    setApiError(null);
    setPhase('deleting');

    try {
      await deleteMediaAsset(targetId);
      setAsset(null);
      setAltText('');
      setRetryFile(null);
      onChange(null, null);
    } catch (error: unknown) {
      setApiError(normalizeUnknownError(error, labels.genericError));
    } finally {
      setPhase('idle');
    }
  };

  const isBusy = phase !== 'idle';
  const acceptAttr = allowedMimeTypes.join(',');

  return (
    <div className={cn('space-y-3', className)}>
      {clientError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-closed)]/40 bg-red-950/40 px-4 py-3 text-sm text-red-100"
        >
          <span>{clientError}</span>
          {retryFile && !isBusy ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void executeUpload(retryFile);
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {labels.retryUploadCta}
            </Button>
          ) : null}
        </div>
      ) : null}

      <ProblemBanner
        error={apiError}
        fallbackMessage={labels.genericError}
        requestIdLabel={labels.requestIdLabel}
      />

      {asset || value !== null ? (
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            {asset && asset.mimeType.startsWith('image/') ? (
              <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[var(--bg-surface)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset.publicUrl}
                  alt={asset.altText ?? asset.originalFilename}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[var(--bg-surface)] text-[var(--accent-alpine)]">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="open" dot>
                  {labels.attachedBadge}
                </Badge>
                <span className="text-xs font-mono text-muted tabular-nums">
                  #{asset?.id ?? value}
                </span>
              </div>
              <p className="truncate text-sm font-medium text-primary">
                {asset?.originalFilename ?? `Media #${value}`}
              </p>
              {asset ? (
                <p className="text-xs text-muted tabular-nums">
                  {asset.mimeType} · {formatBytes(asset.sizeBytes)}
                  {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
                </p>
              ) : null}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || isBusy}
            className="border-[var(--status-closed)]/40 text-red-200 hover:bg-red-950/50"
            onClick={() => {
              void handleDeleteAsset();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {phase === 'deleting' ? labels.removingLabel : labels.removeAssetCta}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="media-uploader-alt-text"
              className="mb-1.5 block text-xs font-medium text-secondary"
            >
              {labels.altTextLabel}
            </label>
            <Input
              id="media-uploader-alt-text"
              type="text"
              value={altText}
              onChange={(event) => {
                setAltText(event.target.value);
              }}
              placeholder={labels.altTextPlaceholder}
              disabled={disabled || isBusy}
              maxLength={300}
            />
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              if (!disabled && !isBusy) {
                setIsDragging(true);
              }
            }}
            onDragLeave={() => {
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={cn(
              'rounded-xl border border-dashed p-6 text-center transition-colors',
              isDragging
                ? 'border-[var(--accent-alpine)] bg-[var(--accent-alpine)]/10'
                : 'border-[var(--glass-border)] bg-[var(--bg-canvas)]/55 hover:border-white/25',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptAttr}
              onChange={handleFileInputChange}
              disabled={disabled || isBusy}
              className="sr-only"
              aria-label={labels.chooseFileCta}
            />

            {phase === 'uploading' || phase === 'presigning' || phase === 'confirming' ? (
              <div className="mx-auto max-w-sm space-y-3">
                <div className="flex items-center justify-between text-xs text-secondary">
                  <span className="inline-flex items-center gap-2 font-medium text-primary">
                    <UploadCloud
                      className="h-4 w-4 text-[var(--accent-alpine)]"
                      aria-hidden="true"
                    />
                    {phase === 'confirming' ? labels.confirmingLabel : labels.uploadingLabel}
                  </span>
                  <span className="font-mono font-semibold text-primary tabular-nums">
                    {progress}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-white/10"
                >
                  <div
                    className="h-full rounded-full bg-[var(--accent-alpine)] transition-all duration-150 motion-reduce:transition-none"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                {phase === 'uploading' ? (
                  <Button type="button" variant="ghost" size="sm" onClick={handleCancelUpload}>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    {labels.cancelUploadCta}
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--bg-surface)] text-[var(--accent-alpine)]">
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-primary">{labels.dropzoneTitle}</p>
                  <p className="text-xs text-muted">{labels.dropzoneHint}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || isBusy}
                  onClick={() => {
                    fileInputRef.current?.click();
                  }}
                >
                  {labels.chooseFileCta}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
