import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { COMMUNITY_POST_MODERATION_PORT } from '../../common/ports/community-post-moderation.port.js';
import { MediaModule } from '../media/media.module.js';
import { CommunityPostModerationAdapter } from './adapters/community-post-moderation.adapter.js';
import { CommunityController } from './community.controller.js';
import { CommunityService } from './community.service.js';
import { CommunityPostEntity } from './entities/community-post.entity.js';
import { CommunityPostMapper } from './mappers/community-post.mapper.js';
import { CommunityPostOwnershipPolicy } from './policies/community-post-ownership.policy.js';
import { CommunityPostRepository } from './repositories/community-post.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([CommunityPostEntity]), MediaModule],
  controllers: [CommunityController],
  providers: [
    CommunityPostRepository,
    CommunityPostMapper,
    CommunityPostOwnershipPolicy,
    CommunityService,
    CommunityPostModerationAdapter,
    {
      provide: COMMUNITY_POST_MODERATION_PORT,
      useExisting: CommunityPostModerationAdapter,
    },
  ],
  exports: [COMMUNITY_POST_MODERATION_PORT],
})
export class CommunityModule {}
