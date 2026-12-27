import { COMMUNITY_POST_STATUS, MODERATION_DECISION_ACTION } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertValidCommunityPostTransition,
  canTransitionCommunityPostStatus,
  resolveModerationActionTransition,
} from '../../src/modules/community/community-post-state-machine.js';

describe('Community post moderation state machine', () => {
  it('allows valid lifecycle transitions', () => {
    expect(
      canTransitionCommunityPostStatus(
        COMMUNITY_POST_STATUS.DRAFT,
        COMMUNITY_POST_STATUS.PENDING_REVIEW,
      ),
    ).toBe(true);
    expect(
      canTransitionCommunityPostStatus(
        COMMUNITY_POST_STATUS.PENDING_REVIEW,
        COMMUNITY_POST_STATUS.PUBLISHED,
      ),
    ).toBe(true);
    expect(
      canTransitionCommunityPostStatus(
        COMMUNITY_POST_STATUS.PUBLISHED,
        COMMUNITY_POST_STATUS.FLAGGED,
      ),
    ).toBe(true);
    expect(
      canTransitionCommunityPostStatus(
        COMMUNITY_POST_STATUS.FLAGGED,
        COMMUNITY_POST_STATUS.PUBLISHED,
      ),
    ).toBe(true);
    expect(
      canTransitionCommunityPostStatus(
        COMMUNITY_POST_STATUS.REJECTED,
        COMMUNITY_POST_STATUS.PENDING_REVIEW,
      ),
    ).toBe(true);
    expect(
      canTransitionCommunityPostStatus(
        COMMUNITY_POST_STATUS.PUBLISHED,
        COMMUNITY_POST_STATUS.ARCHIVED,
      ),
    ).toBe(true);
  });

  it('rejects illegal transitions with ConflictException (409)', () => {
    expect(() =>
      assertValidCommunityPostTransition(
        COMMUNITY_POST_STATUS.DRAFT,
        COMMUNITY_POST_STATUS.PUBLISHED,
      ),
    ).toThrow(ConflictException);

    expect(() =>
      assertValidCommunityPostTransition(
        COMMUNITY_POST_STATUS.ARCHIVED,
        COMMUNITY_POST_STATUS.PUBLISHED,
      ),
    ).toThrow(ConflictException);

    expect(() =>
      assertValidCommunityPostTransition(
        COMMUNITY_POST_STATUS.PUBLISHED,
        COMMUNITY_POST_STATUS.DRAFT,
      ),
    ).toThrow(ConflictException);
  });

  it('maps valid moderation actions and rejects illegal ones with 409', () => {
    expect(
      resolveModerationActionTransition(
        COMMUNITY_POST_STATUS.PENDING_REVIEW,
        MODERATION_DECISION_ACTION.APPROVE,
      ),
    ).toBe(COMMUNITY_POST_STATUS.PUBLISHED);

    expect(
      resolveModerationActionTransition(
        COMMUNITY_POST_STATUS.FLAGGED,
        MODERATION_DECISION_ACTION.RESTORE,
      ),
    ).toBe(COMMUNITY_POST_STATUS.PUBLISHED);

    expect(() =>
      resolveModerationActionTransition(
        COMMUNITY_POST_STATUS.DRAFT,
        MODERATION_DECISION_ACTION.APPROVE,
      ),
    ).toThrow(ConflictException);

    expect(() =>
      resolveModerationActionTransition(
        COMMUNITY_POST_STATUS.PUBLISHED,
        MODERATION_DECISION_ACTION.RESTORE,
      ),
    ).toThrow(ConflictException);

    expect(() =>
      resolveModerationActionTransition(
        COMMUNITY_POST_STATUS.ARCHIVED,
        MODERATION_DECISION_ACTION.FLAG,
      ),
    ).toThrow(ConflictException);
  });
});
