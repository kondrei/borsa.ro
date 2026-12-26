import { EVENT_STATUS } from '@borsa/shared';
import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertValidEventTransition } from '../../src/modules/events/event-state-machine.js';

describe('assertValidEventTransition', () => {
  it('allows valid lifecycle transitions', () => {
    expect(() =>
      assertValidEventTransition(EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED),
    ).not.toThrow();
    expect(() =>
      assertValidEventTransition(EVENT_STATUS.DRAFT, EVENT_STATUS.ARCHIVED),
    ).not.toThrow();
    expect(() =>
      assertValidEventTransition(EVENT_STATUS.PUBLISHED, EVENT_STATUS.CANCELLED),
    ).not.toThrow();
    expect(() =>
      assertValidEventTransition(EVENT_STATUS.PUBLISHED, EVENT_STATUS.ARCHIVED),
    ).not.toThrow();
    expect(() =>
      assertValidEventTransition(EVENT_STATUS.CANCELLED, EVENT_STATUS.ARCHIVED),
    ).not.toThrow();
  });

  it('throws ConflictException on illegal transitions', () => {
    expect(() => assertValidEventTransition(EVENT_STATUS.DRAFT, EVENT_STATUS.CANCELLED)).toThrow(
      ConflictException,
    );
    expect(() => assertValidEventTransition(EVENT_STATUS.PUBLISHED, EVENT_STATUS.DRAFT)).toThrow(
      ConflictException,
    );
    expect(() =>
      assertValidEventTransition(EVENT_STATUS.CANCELLED, EVENT_STATUS.PUBLISHED),
    ).toThrow(ConflictException);
    expect(() => assertValidEventTransition(EVENT_STATUS.ARCHIVED, EVENT_STATUS.PUBLISHED)).toThrow(
      ConflictException,
    );
  });
});
