import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { describe, expect, it, vi } from 'vitest';
import { DOMAIN_EVENT } from '../../src/common/events/domain-events.js';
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
    id: 4,
    ownerId: 5,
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
    id: 5,
    email: 'member@borsa.ro',
    role: 'member',
    sessionId: 6,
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

    const eventEmitter = {
      emitAsync: vi.fn().mockResolvedValue([]),
    } as unknown as EventEmitter2;

    const service = new MediaService(
      repository,
      new MediaMapper(),
      config,
      storagePort,
      eventEmitter,
    );
    return { service, repository, storagePort, eventEmitter };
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

  it('soft-deletes asset, calls MediaStoragePort.deleteObject, and emits audit log', async () => {
    const { service, repository, storagePort, eventEmitter } = createService();
    const asset = createAsset();
    vi.mocked(repository.findById).mockResolvedValueOnce(asset);

    const result = await service.deleteById(asset.id, user, 'req-media-1');

    expect(result).toEqual({ deleted: true, id: asset.id });
    expect(repository.softDeleteById).toHaveBeenCalledWith(asset.id);
    expect(storagePort.deleteObject).toHaveBeenCalledWith(asset.bucket, asset.storageKey);
    expect(eventEmitter.emitAsync).toHaveBeenCalledWith(
      DOMAIN_EVENT.AUDIT_LOG_RECORD,
      expect.objectContaining({
        actorId: user.id,
        actorRole: user.role,
        action: DOMAIN_EVENT.MEDIA_ASSET_DELETED,
        targetType: 'media_asset',
        targetId: asset.id,
        correlationId: 'req-media-1',
      }),
    );

    vi.mocked(repository.findById).mockResolvedValueOnce(null);
    await expect(service.deleteById(asset.id, user)).rejects.toThrow(NotFoundException);
  });
});
