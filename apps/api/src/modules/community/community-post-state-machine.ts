import {
  COMMUNITY_POST_STATUS,
  MODERATION_DECISION_ACTION,
  type CommunityPostStatus,
  type ModerationDecisionAction,
} from '@borsa/shared';
import { ConflictException } from '@nestjs/common';

const ALLOWED_COMMUNITY_POST_TRANSITIONS: Readonly<
  Record<CommunityPostStatus, readonly CommunityPostStatus[]>
> = {
  [COMMUNITY_POST_STATUS.DRAFT]: [
    COMMUNITY_POST_STATUS.PENDING_REVIEW,
    COMMUNITY_POST_STATUS.ARCHIVED,
  ],
  [COMMUNITY_POST_STATUS.PENDING_REVIEW]: [
    COMMUNITY_POST_STATUS.PUBLISHED,
    COMMUNITY_POST_STATUS.REJECTED,
    COMMUNITY_POST_STATUS.FLAGGED,
    COMMUNITY_POST_STATUS.ARCHIVED,
  ],
  [COMMUNITY_POST_STATUS.PUBLISHED]: [
    COMMUNITY_POST_STATUS.FLAGGED,
    COMMUNITY_POST_STATUS.ARCHIVED,
  ],
  [COMMUNITY_POST_STATUS.REJECTED]: [
    COMMUNITY_POST_STATUS.PENDING_REVIEW,
    COMMUNITY_POST_STATUS.ARCHIVED,
  ],
  [COMMUNITY_POST_STATUS.FLAGGED]: [
    COMMUNITY_POST_STATUS.PUBLISHED,
    COMMUNITY_POST_STATUS.REJECTED,
    COMMUNITY_POST_STATUS.ARCHIVED,
  ],
  [COMMUNITY_POST_STATUS.ARCHIVED]: [],
};

const ALLOWED_MODERATION_ACTION_SOURCES: Readonly<
  Record<
    ModerationDecisionAction,
    {
      readonly from: readonly CommunityPostStatus[];
      readonly to: CommunityPostStatus;
    }
  >
> = {
  [MODERATION_DECISION_ACTION.APPROVE]: {
    from: [COMMUNITY_POST_STATUS.PENDING_REVIEW],
    to: COMMUNITY_POST_STATUS.PUBLISHED,
  },
  [MODERATION_DECISION_ACTION.REJECT]: {
    from: [COMMUNITY_POST_STATUS.PENDING_REVIEW, COMMUNITY_POST_STATUS.FLAGGED],
    to: COMMUNITY_POST_STATUS.REJECTED,
  },
  [MODERATION_DECISION_ACTION.FLAG]: {
    from: [COMMUNITY_POST_STATUS.PENDING_REVIEW, COMMUNITY_POST_STATUS.PUBLISHED],
    to: COMMUNITY_POST_STATUS.FLAGGED,
  },
  [MODERATION_DECISION_ACTION.ARCHIVE]: {
    from: [
      COMMUNITY_POST_STATUS.DRAFT,
      COMMUNITY_POST_STATUS.PENDING_REVIEW,
      COMMUNITY_POST_STATUS.PUBLISHED,
      COMMUNITY_POST_STATUS.REJECTED,
      COMMUNITY_POST_STATUS.FLAGGED,
    ],
    to: COMMUNITY_POST_STATUS.ARCHIVED,
  },
  [MODERATION_DECISION_ACTION.RESTORE]: {
    from: [COMMUNITY_POST_STATUS.FLAGGED],
    to: COMMUNITY_POST_STATUS.PUBLISHED,
  },
};

export function canTransitionCommunityPostStatus(
  from: CommunityPostStatus,
  to: CommunityPostStatus,
): boolean {
  return ALLOWED_COMMUNITY_POST_TRANSITIONS[from].includes(to);
}

export function assertValidCommunityPostTransition(
  from: CommunityPostStatus,
  to: CommunityPostStatus,
): void {
  if (!canTransitionCommunityPostStatus(from, to)) {
    throw new ConflictException(
      `Illegal community post status transition from '${from}' to '${to}'.`,
    );
  }
}

export function resolveModerationActionTransition(
  currentStatus: CommunityPostStatus,
  action: ModerationDecisionAction,
): CommunityPostStatus {
  const rule = ALLOWED_MODERATION_ACTION_SOURCES[action];
  if (!rule.from.includes(currentStatus)) {
    throw new ConflictException(
      `Illegal moderation action '${action}' for community post in status '${currentStatus}'.`,
    );
  }
  assertValidCommunityPostTransition(currentStatus, rule.to);
  return rule.to;
}
