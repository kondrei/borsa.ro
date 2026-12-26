import { BUSINESS_CLAIM_STATUS, type BusinessClaimStatus } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';

const ALLOWED_CLAIM_TRANSITIONS: Readonly<
  Record<BusinessClaimStatus, readonly BusinessClaimStatus[]>
> = {
  [BUSINESS_CLAIM_STATUS.PENDING]: [
    BUSINESS_CLAIM_STATUS.APPROVED,
    BUSINESS_CLAIM_STATUS.REJECTED,
    BUSINESS_CLAIM_STATUS.WITHDRAWN,
  ],
  [BUSINESS_CLAIM_STATUS.APPROVED]: [],
  [BUSINESS_CLAIM_STATUS.REJECTED]: [],
  [BUSINESS_CLAIM_STATUS.WITHDRAWN]: [],
};

export function canTransitionBusinessClaimStatus(
  from: BusinessClaimStatus,
  to: BusinessClaimStatus,
): boolean {
  return ALLOWED_CLAIM_TRANSITIONS[from].includes(to);
}

export function assertBusinessClaimStatusTransition(
  from: BusinessClaimStatus,
  to: BusinessClaimStatus,
): void {
  if (!canTransitionBusinessClaimStatus(from, to)) {
    throw new ConflictException(
      `Illegal business claim status transition from "${from}" to "${to}".`,
    );
  }
}
