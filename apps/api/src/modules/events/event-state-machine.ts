import { EVENT_STATUS, type EventStatus } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';

const ALLOWED_EVENT_TRANSITIONS: Readonly<Record<EventStatus, readonly EventStatus[]>> = {
  [EVENT_STATUS.DRAFT]: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.ARCHIVED],
  [EVENT_STATUS.PUBLISHED]: [EVENT_STATUS.CANCELLED, EVENT_STATUS.ARCHIVED],
  [EVENT_STATUS.CANCELLED]: [EVENT_STATUS.ARCHIVED],
  [EVENT_STATUS.ARCHIVED]: [],
};

export function assertValidEventTransition(from: EventStatus, to: EventStatus): void {
  const allowed = ALLOWED_EVENT_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new ConflictException(`Illegal event status transition from "${from}" to "${to}".`);
  }
}
