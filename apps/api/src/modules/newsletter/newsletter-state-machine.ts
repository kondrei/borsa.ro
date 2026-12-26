import { SUBSCRIBER_STATUS, type SubscriberStatus } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';

const ALLOWED_SUBSCRIBER_TRANSITIONS: Readonly<
  Record<SubscriberStatus, readonly SubscriberStatus[]>
> = {
  [SUBSCRIBER_STATUS.PENDING_CONFIRMATION]: [
    SUBSCRIBER_STATUS.CONFIRMED,
    SUBSCRIBER_STATUS.UNSUBSCRIBED,
  ],
  [SUBSCRIBER_STATUS.CONFIRMED]: [SUBSCRIBER_STATUS.UNSUBSCRIBED],
  [SUBSCRIBER_STATUS.UNSUBSCRIBED]: [SUBSCRIBER_STATUS.PENDING_CONFIRMATION],
};

export function canTransitionSubscriberStatus(
  from: SubscriberStatus,
  to: SubscriberStatus,
): boolean {
  return ALLOWED_SUBSCRIBER_TRANSITIONS[from].includes(to);
}

export function assertSubscriberStatusTransition(
  from: SubscriberStatus,
  to: SubscriberStatus,
): void {
  if (!canTransitionSubscriberStatus(from, to)) {
    throw new ConflictException(`Illegal subscriber status transition from "${from}" to "${to}"`);
  }
}
