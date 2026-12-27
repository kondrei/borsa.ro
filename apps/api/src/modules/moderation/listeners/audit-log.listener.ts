import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../../common/events/domain-events.js';
import { AuditLogRepository } from '../repositories/audit-log.repository.js';

@Injectable()
export class AuditLogListener {
  private readonly logger = new Logger(AuditLogListener.name);

  public constructor(private readonly auditLogRepository: AuditLogRepository) {}

  @OnEvent(DOMAIN_EVENT.AUDIT_LOG_RECORD, { async: false })
  public async handleAuditLogEvent(payload: AuditLogEventPayload): Promise<void> {
    try {
      await this.auditLogRepository.createAndSave({
        actorId: payload.actorId,
        actorRole: payload.actorRole,
        action: payload.action,
        targetType: payload.targetType,
        targetId: payload.targetId,
        correlationId: payload.correlationId ?? null,
        metadata: payload.metadata ? { ...payload.metadata } : {},
        occurredAt: payload.occurredAt ?? new Date(),
      });
    } catch (error) {
      this.logger.error(
        `Failed to persist domain audit log event "${payload.action}" for ${payload.targetType}#${String(payload.targetId)}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
