import type {
  AbuseReportResponse,
  AuditLogResponse,
  ModerationDecisionResponse,
} from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import type { AbuseReportEntity } from '../entities/abuse-report.entity.js';
import type { AuditLogEntity } from '../entities/audit-log.entity.js';
import type { ModerationDecisionEntity } from '../entities/moderation-decision.entity.js';

@Injectable()
export class ModerationMapper {
  public toDecisionResponse(entity: ModerationDecisionEntity): ModerationDecisionResponse {
    return {
      id: entity.id,
      targetType: entity.targetType,
      targetId: entity.targetId,
      moderatorId: entity.moderatorId,
      action: entity.action,
      previousStatus: entity.previousStatus,
      nextStatus: entity.nextStatus,
      reason: entity.reason,
      createdAt: entity.createdAt.toISOString(),
    };
  }

  public toAbuseReportResponse(entity: AbuseReportEntity): AbuseReportResponse {
    return {
      id: entity.id,
      targetType: entity.targetType,
      targetId: entity.targetId,
      reporterId: entity.reporterId,
      reason: entity.reason,
      details: entity.details,
      status: entity.status,
      reviewedById: entity.reviewedById,
      reviewedAt: entity.reviewedAt ? entity.reviewedAt.toISOString() : null,
      resolutionNote: entity.resolutionNote,
      version: entity.version,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  public toAuditLogResponse(entity: AuditLogEntity): AuditLogResponse {
    return {
      id: entity.id,
      actorId: entity.actorId,
      actorRole: entity.actorRole,
      action: entity.action,
      targetType: entity.targetType,
      targetId: entity.targetId,
      correlationId: entity.correlationId,
      metadata: entity.metadata,
      occurredAt: entity.occurredAt.toISOString(),
      createdAt: entity.createdAt.toISOString(),
    };
  }
}
