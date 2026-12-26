import { BUSINESS_STATUS, type BusinessStatus } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';

const ALLOWED_BUSINESS_TRANSITIONS: Readonly<Record<BusinessStatus, readonly BusinessStatus[]>> = {
  [BUSINESS_STATUS.DRAFT]: [BUSINESS_STATUS.PUBLISHED, BUSINESS_STATUS.ARCHIVED],
  [BUSINESS_STATUS.PUBLISHED]: [
    BUSINESS_STATUS.SUSPENDED,
    BUSINESS_STATUS.ARCHIVED,
    BUSINESS_STATUS.DRAFT,
  ],
  [BUSINESS_STATUS.SUSPENDED]: [BUSINESS_STATUS.PUBLISHED, BUSINESS_STATUS.ARCHIVED],
  [BUSINESS_STATUS.ARCHIVED]: [BUSINESS_STATUS.DRAFT],
};

export function canTransitionBusinessStatus(
  from: BusinessStatus,
  to: BusinessStatus,
): boolean {
  return ALLOWED_BUSINESS_TRANSITIONS[from].includes(to);
}

export function assertBusinessStatusTransition(
  from: BusinessStatus,
  to: BusinessStatus,
): void {
  if (!canTransitionBusinessStatus(from, to)) {
    throw new ConflictException(
      `Illegal business listing status transition from "${from}" to "${to}".`,
    );
  }
}
