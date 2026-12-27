import { SUBSCRIPTION_STATUS } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertSubscriptionStatusTransition,
  canTransitionSubscriptionStatus,
} from '../../src/modules/billing/subscription-state-machine.js';

describe('Subscription state machine', () => {
  it('allows valid lifecycle transitions', () => {
    expect(
      canTransitionSubscriptionStatus(SUBSCRIPTION_STATUS.PENDING, SUBSCRIPTION_STATUS.ACTIVE),
    ).toBe(true);
    expect(
      canTransitionSubscriptionStatus(SUBSCRIPTION_STATUS.PENDING, SUBSCRIPTION_STATUS.CANCELED),
    ).toBe(true);
    expect(
      canTransitionSubscriptionStatus(SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.PAST_DUE),
    ).toBe(true);
    expect(
      canTransitionSubscriptionStatus(SUBSCRIPTION_STATUS.PAST_DUE, SUBSCRIPTION_STATUS.ACTIVE),
    ).toBe(true);
    expect(
      canTransitionSubscriptionStatus(SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.CANCELED),
    ).toBe(true);
    expect(
      canTransitionSubscriptionStatus(SUBSCRIPTION_STATUS.PAST_DUE, SUBSCRIPTION_STATUS.EXPIRED),
    ).toBe(true);
  });

  it('throws ConflictException on illegal or terminal transitions', () => {
    expect(() =>
      assertSubscriptionStatusTransition(SUBSCRIPTION_STATUS.PENDING, SUBSCRIPTION_STATUS.PAST_DUE),
    ).toThrow(ConflictException);

    expect(() =>
      assertSubscriptionStatusTransition(SUBSCRIPTION_STATUS.CANCELED, SUBSCRIPTION_STATUS.ACTIVE),
    ).toThrow(ConflictException);

    expect(() =>
      assertSubscriptionStatusTransition(SUBSCRIPTION_STATUS.EXPIRED, SUBSCRIPTION_STATUS.ACTIVE),
    ).toThrow(ConflictException);
  });
});
