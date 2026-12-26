import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { MediaStoragePort } from '../../src/common/ports/media-storage.port.js';
import type { AuthenticatedUser } from '../../src/common/ports/user-read.port.js';
import type { AppConfigService } from '../../src/core/config/app-config.service.js';
import type { MediaAssetEntity } from '../../src/modules/media/entities/media-asset.entity.js';
import { MediaMapper } from '../../src/modules/media/media.mapper.js';
import { MediaService } from '../../src/modules/media/media.service.js';
import type { MediaAssetRepository } from '../../src/modules/media/repositories/media-asset.repository.js';

function createAsset(overrides: Partial<MediaAssetEntity> = {}): MediaAssetEntity {
  const now = new Date('2026-06-01T10:00:00.000Z');
  return {
    id: '44444444-4444-4444-8444-444444444444',
    ownerId: '55555555-5555-4555-8555-555555555555',
    storageKey: 'uploads/2026/06/owner/file.jpg',
    bucket: 'borsa-media-local',
    originalFilename: 'cascada-cailor.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 250000,
    width: null,
    height: null,
    altText: 'Cascada Cailor',
    publicUrl: 'https://cdn.borsa.ro/uploads/2026/06/owner/file.jpg',
    status: 'pending',
    confirmedAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

describe('MediaService', () => {
  const user: AuthenticatedUser = {
    id: '55555555-5555-4555-8555-555555555555',
    email: 'member@borsa.ro',
    role: 'member',
    sessionId: '66666666-6666-4666-8666-666666666666',
  };

  function createService() {
    const repository = {
      findById: vi.fn(),
      existsById: vi.fn(),
      createAndSave: vi.fn(),
      save: vi.fn(),
      softDeleteById: vi.fn(),
    } as unknown as MediaAssetRepository;

    const storagePort: MediaStoragePort = {
      createPresignedUpload: vi.fn().mockResolvedValue({
        uploadUrl: 'https://uploads.borsa.ro/borsa-media-local/uploads/test.jpg?signature=abc',
        method: 'PUT',
        headers: { 'content-type': 'image/jpeg', 'content-length': '250000' },
        expiresAt: new Date('2026-06-01T10:05:00.000Z'),
        publicUrl: 'https://cdn.borsa.ro/uploads/test.jpg',
      }),
      deleteObject: vi.fn().mockResolvedValue(undefined),
    };

    const config = {
      mediaMaxUploadBytes: 1024 * 1024,
      mediaBucket: 'borsa-media-local',
      mediaPresignTtlSeconds: 300,
    } as AppConfigService;

    const service = new MediaService(repository, new MediaMapper(), config, storagePort);
    return { service, repository, storagePort };
  }

  it('creates a pending media asset and returns presigned upload URL', async () => {
    const { service, repository, storagePort } = createService();
    vi.mocked(repository.createAndSave).mockResolvedValue(createAsset());

    const result = await service.createPresignedUpload(user, {
      filename: 'cascada-cailor.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 250000,
      altText: 'Cascada Cailor',
    });

    expect(storagePort.createPresignedUpload).toHaveBeenCalledOnce();
    expect(result.method).toBe('PUT');
    expect(result.asset.status).toBe('pending');
    expect(result.uploadUrl).toContain('signature=abc');
  });

  it('rejects uploads exceeding configured max upload bytes', async () => {
    const { service } = createService();

    await expect(
      service.createPresignedUpload(user, {
        filename: 'huge.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 2 * 1024 * 1024,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('confirms pending uploads and rejects re-confirming ready assets with 409', async () => {
    const { service, repository } = createService();
    const pendingAsset = createAsset({ status: 'pending' });
    vi.mocked(repository.findById).mockResolvedValueOnce(pendingAsset);
    vi.mocked(repository.save).mockImplementation(async (entity) => entity);

    const confirmed = await service.confirmUpload(pendingAsset.id, {
      width: 1920,
      height: 1080,
    });
    expect(confirmed.status).toBe('ready');
    expect(confirmed.width).toBe(1920);
    expect(confirmed.confirmedAt).not.toBeNull();

    vi.mocked(repository.findById).mockResolvedValueOnce(createAsset({ status: 'ready' }));
    await expect(service.confirmUpload(pendingAsset.id, {})).rejects.toThrow(ConflictException);
  });

  it('soft-deletes asset and calls MediaStoragePort.deleteObject', async () => {
    const { service, repository, storagePort } = createService();
    const asset = createAsset();
    vi.mocked(repository.findById).mockResolvedValueOnce(asset);

    const result = await service.deleteById(asset.id);

    expect(result).toEqual({ deleted: true, id: asset.id });
    expect(repository.softDeleteById).toHaveBeenCalledWith(asset.id);
    expect(storagePort.deleteObject).toHaveBeenCalledWith(asset.bucket, asset.storageKey);

    vi.mocked(repository.findById).mockResolvedValueOnce(null);
    await expect(service.deleteById(asset.id)).rejects.toThrow(NotFoundException);
  });
});
