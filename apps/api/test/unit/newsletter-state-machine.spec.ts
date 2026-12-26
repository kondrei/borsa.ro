import { SUBSCRIBER_STATUS } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertSubscriberStatusTransition,
  canTransitionSubscriberStatus,
} from '../../src/modules/newsletter/newsletter-state-machine.js';

describe('newsletter-state-machine', () => {
  it('allows valid double opt-in and unsubscribe lifecycle transitions', () => {
    expect(
      canTransitionSubscriberStatus(
        SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
        SUBSCRIBER_STATUS.CONFIRMED,
      ),
    ).toBe(true);
    expect(
      canTransitionSubscriberStatus(
        SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
        SUBSCRIBER_STATUS.UNSUBSCRIBED,
      ),
    ).toBe(true);
    expect(
      canTransitionSubscriberStatus(SUBSCRIBER_STATUS.CONFIRMED, SUBSCRIBER_STATUS.UNSUBSCRIBED),
    ).toBe(true);
    expect(
      canTransitionSubscriberStatus(
        SUBSCRIBER_STATUS.UNSUBSCRIBED,
        SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
      ),
    ).toBe(true);
  });

  it('rejects illegal transitions with 409 ConflictException', () => {
    expect(() =>
      assertSubscriberStatusTransition(SUBSCRIBER_STATUS.UNSUBSCRIBED, SUBSCRIBER_STATUS.CONFIRMED),
    ).toThrow(ConflictException);

    expect(() =>
      assertSubscriberStatusTransition(
        SUBSCRIBER_STATUS.CONFIRMED,
        SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
      ),
    ).toThrow(ConflictException);

    expect(() =>
      assertSubscriberStatusTransition(SUBSCRIBER_STATUS.CONFIRMED, SUBSCRIBER_STATUS.CONFIRMED),
    ).toThrow(ConflictException);
  });
});
