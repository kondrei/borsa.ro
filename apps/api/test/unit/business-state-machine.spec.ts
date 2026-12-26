import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertBusinessStatusTransition,
  canTransitionBusinessStatus,
} from '../../src/modules/directory/business-state-machine.js';

describe('business-state-machine', () => {
  it('allows valid business lifecycle transitions', () => {
    const allowedPairs = [
      ['draft', 'published'],
      ['draft', 'archived'],
      ['published', 'suspended'],
      ['published', 'archived'],
      ['published', 'draft'],
      ['suspended', 'published'],
      ['suspended', 'archived'],
      ['archived', 'draft'],
    ] as const;

    for (const [from, to] of allowedPairs) {
      expect(canTransitionBusinessStatus(from, to)).toBe(true);
      expect(() => assertBusinessStatusTransition(from, to)).not.toThrow();
    }
  });

  it('rejects illegal transitions with ConflictException (409)', () => {
    const illegalPairs = [
      ['draft', 'draft'],
      ['draft', 'suspended'],
      ['published', 'published'],
      ['suspended', 'draft'],
      ['suspended', 'suspended'],
      ['archived', 'published'],
      ['archived', 'suspended'],
      ['archived', 'archived'],
    ] as const;

    for (const [from, to] of illegalPairs) {
      expect(canTransitionBusinessStatus(from, to)).toBe(false);
      expect(() => assertBusinessStatusTransition(from, to)).toThrow(ConflictException);
    }
  });
});
