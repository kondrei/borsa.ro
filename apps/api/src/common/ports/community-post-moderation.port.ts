import type {
  CommunityPostDetailResponse,
  CommunityPostStatus,
  ListModerationQueueQuery,
  ModerationDecisionAction,
  PaginatedResult,
} from '@borsa/shared';
import type { EntityManager } from 'typeorm';

export const COMMUNITY_POST_MODERATION_PORT = Symbol('COMMUNITY_POST_MODERATION_PORT');

export interface CommunityPostTransitionResult {
  readonly postId: number;
  readonly previousStatus: CommunityPostStatus;
  readonly nextStatus: CommunityPostStatus;
}

export interface CommunityPostModerationPort {
  existsById(postId: number, manager?: EntityManager): Promise<boolean>;
  listModerationQueue(
    query: ListModerationQueueQuery,
  ): Promise<PaginatedResult<CommunityPostDetailResponse>>;
  applyModerationAction(
    postId: number,
    action: ModerationDecisionAction,
    now: Date,
    manager: EntityManager,
  ): Promise<CommunityPostTransitionResult>;
}
