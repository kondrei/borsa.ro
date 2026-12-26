import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertBusinessClaimStatusTransition,
  canTransitionBusinessClaimStatus,
} from '../../src/modules/directory/claim-state-machine.js';

describe('claim-state-machine', () => {
  it('allows pending -> approved, rejected, or withdrawn', () => {
    expect(canTransitionBusinessClaimStatus('pending', 'approved')).toBe(true);
    expect(canTransitionBusinessClaimStatus('pending', 'rejected')).toBe(true);
    expect(canTransitionBusinessClaimStatus('pending', 'withdrawn')).toBe(true);
    expect(() => assertBusinessClaimStatusTransition('pending', 'approved')).not.toThrow();
    expect(() => assertBusinessClaimStatusTransition('pending', 'rejected')).not.toThrow();
    expect(() => assertBusinessClaimStatusTransition('pending', 'withdrawn')).not.toThrow();
  });

  it('rejects transitions from terminal claim statuses with ConflictException (409)', () => {
    const illegalPairs = [
      ['pending', 'pending'],
      ['approved', 'rejected'],
      ['approved', 'withdrawn'],
      ['approved', 'pending'],
      ['rejected', 'approved'],
      ['rejected', 'withdrawn'],
      ['withdrawn', 'approved'],
      ['withdrawn', 'rejected'],
    ] as const;

    for (const [from, to] of illegalPairs) {
      expect(canTransitionBusinessClaimStatus(from, to)).toBe(false);
      expect(() => assertBusinessClaimStatusTransition(from, to)).toThrow(ConflictException);
    }
  });
});
