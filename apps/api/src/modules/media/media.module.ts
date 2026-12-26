import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MEDIA_READ_PORT } from '../../common/ports/media-read.port.js';
import { MEDIA_STORAGE_PORT } from '../../common/ports/media-storage.port.js';
import { LocalMockMediaStorageAdapter } from './adapters/local-mock-media-storage.adapter.js';
import { MediaReadAdapter } from './adapters/media-read.adapter.js';
import { MediaAssetEntity } from './entities/media-asset.entity.js';
import { MediaController } from './media.controller.js';
import { MediaMapper } from './media.mapper.js';
import { MediaService } from './media.service.js';
import { MediaAssetOwnershipPolicy } from './policies/media-asset-ownership.policy.js';
import { MediaAssetRepository } from './repositories/media-asset.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([MediaAssetEntity])],
  controllers: [MediaController],
  providers: [
    MediaAssetRepository,
    MediaMapper,
    MediaService,
    MediaAssetOwnershipPolicy,
    LocalMockMediaStorageAdapter,
    MediaReadAdapter,
    {
      provide: MEDIA_STORAGE_PORT,
      useExisting: LocalMockMediaStorageAdapter,
    },
    {
      provide: MEDIA_READ_PORT,
      useExisting: MediaReadAdapter,
    },
  ],
  exports: [MEDIA_READ_PORT, MEDIA_STORAGE_PORT],
})
export class MediaModule {}
