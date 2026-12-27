import {
  COMMUNITY_POST_STATUS,
  type CommunityPostDetailResponse,
  type ListModerationQueueQuery,
  type ModerationDecisionAction,
  type PaginatedResult,
} from '@borsa/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { createPaginatedResult } from '../../../common/pagination/paginated-result.js';
import type {
  CommunityPostModerationPort,
  CommunityPostTransitionResult,
} from '../../../common/ports/community-post-moderation.port.js';
import { resolveModerationActionTransition } from '../community-post-state-machine.js';
import { CommunityPostMapper } from '../mappers/community-post.mapper.js';
import { CommunityPostRepository } from '../repositories/community-post.repository.js';

@Injectable()
export class CommunityPostModerationAdapter implements CommunityPostModerationPort {
  public constructor(
    private readonly communityPostRepository: CommunityPostRepository,
    private readonly communityPostMapper: CommunityPostMapper,
  ) {}

  public existsById(postId: number, manager?: EntityManager): Promise<boolean> {
    return this.communityPostRepository.existsById(postId, manager);
  }

  public async listModerationQueue(
    query: ListModerationQueueQuery,
  ): Promise<PaginatedResult<CommunityPostDetailResponse>> {
    const { items, total } = await this.communityPostRepository.findModerationQueuePaginated(query);
    return createPaginatedResult(
      items.map((item) => this.communityPostMapper.toDetailResponse(item)),
      total,
      query,
    );
  }

  public async applyModerationAction(
    postId: number,
    action: ModerationDecisionAction,
    now: Date,
    manager: EntityManager,
  ): Promise<CommunityPostTransitionResult> {
    const post = await this.communityPostRepository.findById(postId, manager);
    if (!post) {
      throw new NotFoundException('Community post not found.');
    }

    const previousStatus = post.status;
    const nextStatus = resolveModerationActionTransition(previousStatus, action);

    post.status = nextStatus;
    if (nextStatus === COMMUNITY_POST_STATUS.PUBLISHED && post.publishedAt === null) {
      post.publishedAt = now;
    }

    await this.communityPostRepository.save(post, manager);

    return {
      postId: post.id,
      previousStatus,
      nextStatus,
    };
  }
}
