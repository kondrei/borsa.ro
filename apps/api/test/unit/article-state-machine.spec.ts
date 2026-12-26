import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertArticleStatusTransition,
  canTransitionArticleStatus,
} from '../../src/modules/content/article-state-machine.js';

describe('article-state-machine', () => {
  it('allows draft -> published and published -> archived', () => {
    expect(canTransitionArticleStatus('draft', 'published')).toBe(true);
    expect(canTransitionArticleStatus('published', 'archived')).toBe(true);
    expect(() => assertArticleStatusTransition('draft', 'published')).not.toThrow();
    expect(() => assertArticleStatusTransition('published', 'archived')).not.toThrow();
  });

  it('rejects illegal transitions with ConflictException (409)', () => {
    const illegalPairs = [
      ['draft', 'draft'],
      ['draft', 'archived'],
      ['published', 'draft'],
      ['published', 'published'],
      ['archived', 'draft'],
      ['archived', 'published'],
      ['archived', 'archived'],
    ] as const;

    for (const [from, to] of illegalPairs) {
      expect(canTransitionArticleStatus(from, to)).toBe(false);
      expect(() => assertArticleStatusTransition(from, to)).toThrow(ConflictException);
    }
  });
});
