import {
  CONDITION_KIND,
  CONDITION_SEVERITY,
  CONDITION_SOURCE,
  USER_ROLE,
  USER_STATUS,
} from '@borsa/shared';
import { ServiceUnavailableException } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { describe, expect, it, vi } from 'vitest';
import { DOMAIN_EVENT } from '../../src/common/events/domain-events.js';
import type { AppConfigService } from '../../src/core/config/app-config.service.js';
import { ConditionsMapper } from '../../src/modules/conditions/conditions.mapper.js';
import { ConditionsService } from '../../src/modules/conditions/conditions.service.js';
import type { ConditionSnapshotEntity } from '../../src/modules/conditions/entities/condition-snapshot.entity.js';
import type { ConditionSnapshotRepository } from '../../src/modules/conditions/repositories/condition-snapshot.repository.js';
import { ConditionFetcherRegistry } from '../../src/modules/conditions/strategies/condition-fetcher.registry.js';
import type { ConditionFetcherStrategy } from '../../src/modules/conditions/strategies/condition-fetcher.strategy.js';

function createSnapshotEntity(
  overrides: Partial<ConditionSnapshotEntity> = {},
): ConditionSnapshotEntity {
  const now = new Date('2026-01-16T12:00:00.000Z');
  return {
    id: 1,
    kind: CONDITION_KIND.WEATHER,
    severity: CONDITION_SEVERITY.NORMAL,
    source: CONDITION_SOURCE.UPSTREAM,
    summaryRo: 'Vreme bună în Borșa.',
    summaryEn: 'Good weather in Borșa.',
    summaryIt: 'Bel tempo a Borșa.',
    payload: { temperatureC: 3, windKph: 10 },
    fetchedAt: now,
    expiresAt: new Date(now.getTime() + 900_000),
    isManualOverride: false,
    overrideReason: null,
    overriddenByUserId: null,
    lastError: null,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

describe('ConditionsService', () => {
  const mapper = new ConditionsMapper();
  const config = {
    conditionsCacheTtlSeconds: 900,
    conditionsSchedulerEnabled: false,
  } as unknown as AppConfigService;
  const createEventEmitter = (): EventEmitter2 =>
    ({
      emitAsync: vi.fn().mockResolvedValue([]),
    }) as unknown as EventEmitter2;

  it('returns cached snapshot without hitting upstream when TTL has not expired', async () => {
    const cached = createSnapshotEntity();
    const fetchMock = vi.fn();
    const strategy: ConditionFetcherStrategy = {
      kind: CONDITION_KIND.WEATHER,
      fetch: fetchMock,
    };
    const repo = {
      findByKind: vi.fn().mockResolvedValue(cached),
      upsertSnapshot: vi.fn(),
      recordLastError: vi.fn(),
    } as unknown as ConditionSnapshotRepository;

    const service = new ConditionsService(
      repo,
      new ConditionFetcherRegistry([strategy]),
      mapper,
      config,
      createEventEmitter(),
    );

    const result = await service.getByKind(
      CONDITION_KIND.WEATHER,
      new Date('2026-01-16T12:05:00.000Z'),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.isStale).toBe(false);
    expect(result.summaryRo).toBe('Vreme bună în Borșa.');
  });

  it('returns cached snapshot with isStale: true when TTL expired and upstream fails', async () => {
    const expired = createSnapshotEntity({
      expiresAt: new Date('2026-01-16T12:15:00.000Z'),
    });
    const withError = createSnapshotEntity({
      expiresAt: new Date('2026-01-16T12:15:00.000Z'),
      lastError: 'Upstream meteo timeout',
    });

    const strategy: ConditionFetcherStrategy = {
      kind: CONDITION_KIND.WEATHER,
      fetch: vi.fn().mockRejectedValue(new Error('Upstream meteo timeout')),
    };
    const repo = {
      findByKind: vi.fn().mockResolvedValue(expired),
      upsertSnapshot: vi.fn(),
      recordLastError: vi.fn().mockResolvedValue(withError),
    } as unknown as ConditionSnapshotRepository;

    const service = new ConditionsService(
      repo,
      new ConditionFetcherRegistry([strategy]),
      mapper,
      config,
      createEventEmitter(),
    );

    const result = await service.getByKind(
      CONDITION_KIND.WEATHER,
      new Date('2026-01-16T12:20:00.000Z'),
    );

    expect(result.isStale).toBe(true);
    expect(result.lastError).toBe('Upstream meteo timeout');
    expect(result.summaryRo).toBe('Vreme bună în Borșa.');
  });

  it('throws 503 ServiceUnavailableException when upstream fails and no cached snapshot exists', async () => {
    const strategy: ConditionFetcherStrategy = {
      kind: CONDITION_KIND.ROAD_PRISLOP,
      fetch: vi.fn().mockRejectedValue(new Error('DN18 feed offline')),
    };
    const repo = {
      findByKind: vi.fn().mockResolvedValue(null),
      upsertSnapshot: vi.fn(),
      recordLastError: vi.fn(),
    } as unknown as ConditionSnapshotRepository;

    const service = new ConditionsService(
      repo,
      new ConditionFetcherRegistry([strategy]),
      mapper,
      config,
      createEventEmitter(),
    );

    await expect(
      service.getByKind(CONDITION_KIND.ROAD_PRISLOP, new Date('2026-01-16T12:20:00.000Z')),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('preserves active manual override during refreshAll', async () => {
    const now = new Date('2026-01-16T12:00:00.000Z');
    const overrideEntity = createSnapshotEntity({
      kind: CONDITION_KIND.ROAD_PRISLOP,
      severity: CONDITION_SEVERITY.CRITICAL,
      source: CONDITION_SOURCE.MANUAL_OVERRIDE,
      summaryRo: 'Pasul Prislop închis temporar pentru deszăpezire.',
      isManualOverride: true,
      overrideReason: 'Confirmare Poliția Rutieră Maramureș',
      overriddenByUserId: 42,
      expiresAt: new Date(now.getTime() + 3600_000),
    });

    const fetchMock = vi.fn();
    const strategy: ConditionFetcherStrategy = {
      kind: CONDITION_KIND.ROAD_PRISLOP,
      fetch: fetchMock,
    };
    const repo = {
      findByKind: vi.fn().mockResolvedValue(overrideEntity),
      upsertSnapshot: vi.fn().mockResolvedValue(overrideEntity),
      recordLastError: vi.fn(),
    } as unknown as ConditionSnapshotRepository;

    const eventEmitter = createEventEmitter();
    const service = new ConditionsService(
      repo,
      new ConditionFetcherRegistry([strategy]),
      mapper,
      config,
      eventEmitter,
    );

    const overview = await service.refreshAll({ kinds: [CONDITION_KIND.ROAD_PRISLOP] }, now);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(overview.items[0]?.isManualOverride).toBe(true);
    expect(overview.items[0]?.isStale).toBe(false);

    const saved = await service.setManualOverride(
      CONDITION_KIND.ROAD_PRISLOP,
      {
        id: 42,
        email: 'admin@borsa.ro',
        displayName: 'Admin',
        role: USER_ROLE.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
      {
        severity: CONDITION_SEVERITY.CRITICAL,
        summaryRo: 'Pasul Prislop închis temporar pentru deszăpezire.',
        payload: { roadOpen: false, chainsRequired: true },
        overrideReason: 'Confirmare Poliția Rutieră Maramureș',
        ttlSeconds: 3600,
      },
      now,
      'req-cond-1',
    );
    expect(saved.overriddenByUserId).toBe(42);
    expect(saved.source).toBe(CONDITION_SOURCE.MANUAL_OVERRIDE);
    expect(eventEmitter.emitAsync).toHaveBeenCalledWith(
      DOMAIN_EVENT.AUDIT_LOG_RECORD,
      expect.objectContaining({
        actorId: 42,
        actorRole: USER_ROLE.ADMIN,
        action: DOMAIN_EVENT.CONDITION_OVERRIDE_SET,
        targetType: 'condition_snapshot',
        targetId: overrideEntity.id,
        correlationId: 'req-cond-1',
      }),
    );
  });

  it('deduplicates concurrent upstream refreshes for the same condition kind', async () => {
    const now = new Date('2026-01-16T13:00:00.000Z');
    const freshEntity = createSnapshotEntity({
      fetchedAt: now,
      expiresAt: new Date(now.getTime() + 3600_000),
      summaryRo: 'Cer senin în Borșa.',
    });

    let resolveFetch: (() => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = () => {
            resolve({
              severity: CONDITION_SEVERITY.NORMAL,
              summaryRo: 'Cer senin în Borșa.',
              summaryEn: 'Clear sky in Borșa.',
              summaryIt: 'Cielo sereno a Borșa.',
              payload: { temperatureC: 5, windKph: 8 },
            });
          };
        }),
    );

    const strategy: ConditionFetcherStrategy = {
      kind: CONDITION_KIND.WEATHER,
      fetch: fetchMock,
    };
    const repo = {
      findByKind: vi.fn().mockResolvedValue(null),
      upsertSnapshot: vi.fn().mockResolvedValue(freshEntity),
      recordLastError: vi.fn(),
    } as unknown as ConditionSnapshotRepository;

    const service = new ConditionsService(
      repo,
      new ConditionFetcherRegistry([strategy]),
      mapper,
      config,
      createEventEmitter(),
    );

    const first = service.getByKind(CONDITION_KIND.WEATHER, now);
    const second = service.getByKind(CONDITION_KIND.WEATHER, now);
    const third = service.getByKind(CONDITION_KIND.WEATHER, now);

    // Wait a microtask so findByKind resolves and fetch() starts
    await Promise.resolve();
    resolveFetch?.();

    const [r1, r2, r3] = await Promise.all([first, second, third]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(r1.summaryRo).toBe('Cer senin în Borșa.');
    expect(r2.summaryRo).toBe('Cer senin în Borșa.');
    expect(r3.summaryRo).toBe('Cer senin în Borșa.');
  });
});
