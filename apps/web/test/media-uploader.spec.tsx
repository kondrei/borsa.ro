import type { MediaAssetResponse, PresignedUploadResponse } from '@borsa/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaUploader } from '@/components/features/media';
import { ApiProblemError } from '@/lib/api';
import { getDashboardDictionary } from '@/lib/i18n';

const {
  requestPresignedUploadMock,
  uploadFileDirectlyToPresignedUrlMock,
  confirmMediaUploadMock,
  deleteMediaAssetMock,
  fetchMediaAssetByIdMock,
} = vi.hoisted(() => ({
  requestPresignedUploadMock: vi.fn(),
  uploadFileDirectlyToPresignedUrlMock: vi.fn(),
  confirmMediaUploadMock: vi.fn(),
  deleteMediaAssetMock: vi.fn(),
  fetchMediaAssetByIdMock: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    requestPresignedUpload: requestPresignedUploadMock,
    uploadFileDirectlyToPresignedUrl: uploadFileDirectlyToPresignedUrlMock,
    confirmMediaUpload: confirmMediaUploadMock,
    deleteMediaAsset: deleteMediaAssetMock,
    fetchMediaAssetById: fetchMediaAssetByIdMock,
  };
});

const labels = getDashboardDictionary('ro').media;

const SAMPLE_ASSET: MediaAssetResponse = {
  id: 42,
  ownerId: 7,
  storageKey: 'uploads/2026/12/7/abc.jpg',
  bucket: 'borsa-media',
  originalFilename: 'pensiune.jpg',
  mimeType: 'image/jpeg',
  sizeBytes: 2048,
  width: 1200,
  height: 800,
  altText: null,
  publicUrl: 'https://cdn.borsa.ro/uploads/2026/12/7/abc.jpg',
  status: 'ready',
  confirmedAt: '2026-12-31T12:00:00.000Z',
  createdAt: '2026-12-31T11:59:00.000Z',
  updatedAt: '2026-12-31T12:00:00.000Z',
};

const SAMPLE_PRESIGN: PresignedUploadResponse = {
  asset: { ...SAMPLE_ASSET, status: 'pending', confirmedAt: null },
  uploadUrl: 'https://s3.eu-central-1.amazonaws.com/borsa-media/uploads/2026/12/7/abc.jpg?sig=1',
  method: 'PUT',
  headers: { 'content-type': 'image/jpeg', 'content-length': '2048' },
  expiresAt: '2026-12-31T12:15:00.000Z',
};

describe('MediaUploader (Direct-to-S3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requests presign metadata via BFF, uploads binary directly to presigned URL, and confirms', async () => {
    requestPresignedUploadMock.mockResolvedValue(SAMPLE_PRESIGN);
    uploadFileDirectlyToPresignedUrlMock.mockImplementation(
      async (
        _file: File,
        _presigned: PresignedUploadResponse,
        opts?: { onProgress?: (p: number) => void },
      ) => {
        opts?.onProgress?.(50);
        opts?.onProgress?.(100);
      },
    );
    confirmMediaUploadMock.mockResolvedValue(SAMPLE_ASSET);

    const onChange = vi.fn();
    render(<MediaUploader labels={labels} value={null} onChange={onChange} />);

    const file = new File([new Uint8Array(2048)], 'pensiune.jpg', { type: 'image/jpeg' });
    const input = screen.getByLabelText(labels.chooseFileCta);
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(42, SAMPLE_ASSET);
    });

    // BFF presign received JSON metadata only, NEVER binary File bytes
    expect(requestPresignedUploadMock).toHaveBeenCalledWith({
      filename: 'pensiune.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 2048,
    });

    // Binary File was sent directly to the presigned S3 URL
    expect(uploadFileDirectlyToPresignedUrlMock).toHaveBeenCalledWith(
      file,
      SAMPLE_PRESIGN,
      expect.objectContaining({ onProgress: expect.any(Function) }),
    );
    expect(confirmMediaUploadMock).toHaveBeenCalledWith(42, expect.any(Object));
  });

  it('rejects disallowed MIME types and oversized files client-side without calling BFF', () => {
    const onChange = vi.fn();
    render(<MediaUploader labels={labels} value={null} onChange={onChange} />);

    const input = screen.getByLabelText(labels.chooseFileCta);

    const badMimeFile = new File(['hello'], 'script.exe', { type: 'application/x-msdownload' });
    fireEvent.change(input, { target: { files: [badMimeFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(labels.invalidTypeError);
    expect(requestPresignedUploadMock).not.toHaveBeenCalled();

    const hugeFile = new File([new Uint8Array(11 * 1024 * 1024)], 'huge.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(input, { target: { files: [hugeFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(labels.fileTooLargeError);
    expect(requestPresignedUploadMock).not.toHaveBeenCalled();
  });

  it('surfaces direct-upload network failure and supports retry', async () => {
    const { DirectUploadError } = await import('@/lib/api');
    requestPresignedUploadMock.mockResolvedValue(SAMPLE_PRESIGN);
    uploadFileDirectlyToPresignedUrlMock
      .mockRejectedValueOnce(new DirectUploadError('network', 'CORS failed'))
      .mockResolvedValueOnce(undefined);
    confirmMediaUploadMock.mockResolvedValue(SAMPLE_ASSET);

    const onChange = vi.fn();
    render(<MediaUploader labels={labels} value={null} onChange={onChange} />);

    const file = new File([new Uint8Array(1024)], 'retry.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText(labels.chooseFileCta), { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(labels.networkError);
    });

    fireEvent.click(screen.getByRole('button', { name: labels.retryUploadCta }));

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(42, SAMPLE_ASSET);
    });
  });

  it('handles DELETE asset and surfaces 403 ownership errors via ProblemBanner', async () => {
    fetchMediaAssetByIdMock.mockResolvedValue(SAMPLE_ASSET);
    deleteMediaAssetMock.mockRejectedValueOnce(
      new ApiProblemError({
        type: 'https://borsa.ro/problems/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: 'You do not own this media asset.',
        instance: '/api/media/42',
        requestId: 'req-media-403',
        timestamp: '2026-12-31T12:00:00.000Z',
      }),
    );

    const onChange = vi.fn();
    render(<MediaUploader labels={labels} value={42} onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText('pensiune.jpg')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: labels.removeAssetCta }));

    await waitFor(() => {
      expect(screen.getByText('You do not own this media asset.')).toBeInTheDocument();
      expect(screen.getByText(/req-media-403/)).toBeInTheDocument();
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});
