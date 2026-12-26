import type { ConditionSnapshotResponse } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import type { ConditionSnapshotEntity } from './entities/condition-snapshot.entity.js';

@Injectable()
export class ConditionsMapper {
  public toResponse(
    entity: ConditionSnapshotEntity,
    now: Date = new Date(),
  ): ConditionSnapshotResponse {
    const isExpired = entity.expiresAt.getTime() <= now.getTime();
    const isStale = entity.isManualOverride ? isExpired : isExpired || entity.lastError !== null;

    return {
      id: entity.id,
      kind: entity.kind,
      severity: entity.severity,
      source: entity.source,
      summaryRo: entity.summaryRo,
      summaryEn: entity.summaryEn,
      summaryIt: entity.summaryIt,
      payload: entity.payload,
      fetchedAt: entity.fetchedAt.toISOString(),
      expiresAt: entity.expiresAt.toISOString(),
      isStale,
      isManualOverride: entity.isManualOverride,
      overrideReason: entity.overrideReason,
      overriddenByUserId: entity.overriddenByUserId,
      lastError: entity.lastError,
      updatedAt: entity.updatedAt.toISOString(),
    };
  }
}
