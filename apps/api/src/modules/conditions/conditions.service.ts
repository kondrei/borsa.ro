import {
  CONDITION_KINDS,
  CONDITION_SOURCE,
  type ConditionKind,
  type ConditionOverviewResponse,
  type ConditionSnapshotResponse,
  type OverrideConditionRequest,
  type RefreshConditionsRequest,
} from '@borsa/shared';
import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { ConditionsMapper } from './conditions.mapper.js';
import type { ConditionSnapshotEntity } from './entities/condition-snapshot.entity.js';
import { ConditionSnapshotRepository } from './repositories/condition-snapshot.repository.js';
import { ConditionFetcherRegistry } from './strategies/condition-fetcher.registry.js';

@Injectable()
export class ConditionsService {
  private readonly logger = new Logger(ConditionsService.name);
  private readonly inFlightRefreshes = new Map<ConditionKind, Promise<ConditionSnapshotResponse>>();

  public constructor(
    private readonly snapshotRepository: ConditionSnapshotRepository,
    private readonly fetcherRegistry: ConditionFetcherRegistry,
    private readonly conditionsMapper: ConditionsMapper,
    private readonly config: AppConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public async getOverview(now: Date = new Date()): Promise<ConditionOverviewResponse> {
    const items = await Promise.all(CONDITION_KINDS.map((kind) => this.getByKind(kind, now)));

    return {
      timezone: 'Europe/Bucharest',
      generatedAt: now.toISOString(),
      items,
    };
  }

  public async getByKind(
    kind: ConditionKind,
    now: Date = new Date(),
  ): Promise<ConditionSnapshotResponse> {
    const cached = await this.snapshotRepository.findByKind(kind);

    if (cached && cached.expiresAt.getTime() > now.getTime()) {
      return this.conditionsMapper.toResponse(cached, now);
    }

    return this.fetchWithStaleFallback(kind, cached, now);
  }

  public async refreshAll(
    input: RefreshConditionsRequest = {},
    now: Date = new Date(),
  ): Promise<ConditionOverviewResponse> {
    const targetKinds = input.kinds ?? CONDITION_KINDS;
    const items: ConditionSnapshotResponse[] = [];

    for (const kind of targetKinds) {
      const cached = await this.snapshotRepository.findByKind(kind);
      if (cached && cached.isManualOverride && cached.expiresAt.getTime() > now.getTime()) {
        items.push(this.conditionsMapper.toResponse(cached, now));
        continue;
      }

      const refreshed = await this.fetchWithStaleFallback(kind, cached, now);
      items.push(refreshed);
    }

    return {
      timezone: 'Europe/Bucharest',
      generatedAt: now.toISOString(),
      items,
    };
  }

  public async setManualOverride(
    kind: ConditionKind,
    user: AuthenticatedUser,
    input: OverrideConditionRequest,
    now: Date = new Date(),
    correlationId: string | null = null,
  ): Promise<ConditionSnapshotResponse> {
    // Ensure kind is registered
    this.fetcherRegistry.get(kind);

    const expiresAt = new Date(now.getTime() + input.ttlSeconds * 1000);
    const saved = await this.snapshotRepository.upsertSnapshot({
      kind,
      severity: input.severity,
      source: CONDITION_SOURCE.MANUAL_OVERRIDE,
      summaryRo: input.summaryRo,
      summaryEn: input.summaryEn ?? null,
      summaryIt: input.summaryIt ?? null,
      payload: input.payload,
      fetchedAt: now,
      expiresAt,
      isManualOverride: true,
      overrideReason: input.overrideReason,
      overriddenByUserId: user.id,
      lastError: null,
    });

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.CONDITION_OVERRIDE_SET,
      targetType: 'condition_snapshot',
      targetId: saved.id,
      correlationId,
      metadata: {
        kind,
        severity: input.severity,
        ttlSeconds: input.ttlSeconds,
        overrideReason: input.overrideReason,
      },
      occurredAt: now,
    });

    return this.conditionsMapper.toResponse(saved, now);
  }

  public async clearManualOverride(
    kind: ConditionKind,
    user: AuthenticatedUser,
    now: Date = new Date(),
    correlationId: string | null = null,
  ): Promise<ConditionSnapshotResponse> {
    const existing = await this.snapshotRepository.findByKind(kind);
    if (!existing || !existing.isManualOverride) {
      throw new NotFoundException(`No active manual override found for condition "${kind}".`);
    }

    const result = await this.fetchWithStaleFallback(kind, existing, now);

    await this.emitAudit({
      actorId: user.id,
      actorRole: user.role,
      action: DOMAIN_EVENT.CONDITION_OVERRIDE_CLEARED,
      targetType: 'condition_snapshot',
      targetId: existing.id,
      correlationId,
      metadata: {
        kind,
        previousOverrideReason: existing.overrideReason,
      },
      occurredAt: now,
    });

    return result;
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }

  private fetchWithStaleFallback(
    kind: ConditionKind,
    cached: ConditionSnapshotEntity | null,
    now: Date,
  ): Promise<ConditionSnapshotResponse> {
    const inFlight = this.inFlightRefreshes.get(kind);
    if (inFlight) {
      return inFlight;
    }

    const request = this.executeFetchWithStaleFallback(kind, cached, now).finally(() => {
      this.inFlightRefreshes.delete(kind);
    });
    this.inFlightRefreshes.set(kind, request);
    return request;
  }

  private async executeFetchWithStaleFallback(
    kind: ConditionKind,
    cached: ConditionSnapshotEntity | null,
    now: Date,
  ): Promise<ConditionSnapshotResponse> {
    const strategy = this.fetcherRegistry.get(kind);

    try {
      const fetched = await strategy.fetch();
      const ttlMs = this.config.conditionsCacheTtlSeconds * 1000;
      const saved = await this.snapshotRepository.upsertSnapshot({
        kind,
        severity: fetched.severity,
        source: CONDITION_SOURCE.UPSTREAM,
        summaryRo: fetched.summaryRo,
        summaryEn: fetched.summaryEn,
        summaryIt: fetched.summaryIt,
        payload: fetched.payload,
        fetchedAt: now,
        expiresAt: new Date(now.getTime() + ttlMs),
        isManualOverride: false,
        overrideReason: null,
        overriddenByUserId: null,
        lastError: null,
      });

      return this.conditionsMapper.toResponse(saved, now);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Upstream condition provider failed.';
      this.logger.warn(`Failed to refresh condition "${kind}": ${message}`);

      if (cached) {
        const updated = await this.snapshotRepository.recordLastError(kind, message);
        const fallback = updated ?? cached;
        return this.conditionsMapper.toResponse(fallback, now);
      }

      throw new ServiceUnavailableException(
        `Live condition "${kind}" is temporarily unavailable and no cached snapshot exists.`,
      );
    }
  }
}
