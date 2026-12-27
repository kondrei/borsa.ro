import { createHash } from 'node:crypto';
import {
  ABUSE_REPORT_STATUS,
  type AbuseReportResponse,
  type AuditLogResponse,
  type CommunityPostDetailResponse,
  type CreateAbuseReportRequest,
  type CreateModerationDecisionRequest,
  type ListAbuseReportsQuery,
  type ListAuditLogsQuery,
  type ListModerationQueueQuery,
  MODERATION_DECISION_ACTION,
  MODERATION_TARGET_TYPE,
  type ModerationDecisionResponse,
  type PaginatedResult,
  type ReviewAbuseReportRequest,
} from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { type AuditLogEventPayload, DOMAIN_EVENT } from '../../common/events/domain-events.js';
import { createPaginatedResult } from '../../common/pagination/paginated-result.js';
import {
  COMMUNITY_POST_MODERATION_PORT,
  type CommunityPostModerationPort,
} from '../../common/ports/community-post-moderation.port.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { ModerationMapper } from './mappers/moderation.mapper.js';
import { AbuseReportRepository } from './repositories/abuse-report.repository.js';
import { AuditLogRepository } from './repositories/audit-log.repository.js';
import { ModerationDecisionRepository } from './repositories/moderation-decision.repository.js';

function hashIpAddress(ipAddress: string | null): string | null {
  if (!ipAddress) {
    return null;
  }
  return createHash('sha256').update(ipAddress).digest('hex');
}

@Injectable()
export class ModerationService {
  public constructor(
    private readonly dataSource: DataSource,
    @Inject(COMMUNITY_POST_MODERATION_PORT)
    private readonly communityPostModerationPort: CommunityPostModerationPort,
    private readonly moderationDecisionRepository: ModerationDecisionRepository,
    private readonly abuseReportRepository: AbuseReportRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly moderationMapper: ModerationMapper,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  public listQueue(
    query: ListModerationQueueQuery,
  ): Promise<PaginatedResult<CommunityPostDetailResponse>> {
    return this.communityPostModerationPort.listModerationQueue(query);
  }

  public async decideOnPost(
    postId: number,
    moderator: AuthenticatedUser,
    input: CreateModerationDecisionRequest,
    correlationId: string | null,
  ): Promise<ModerationDecisionResponse> {
    if (
      (input.action === MODERATION_DECISION_ACTION.REJECT ||
        input.action === MODERATION_DECISION_ACTION.FLAG) &&
      !input.reason
    ) {
      throw new BadRequestException(`Moderation action '${input.action}' requires a reason.`);
    }

    const now = new Date();
    const { decision, transition } = await this.dataSource.transaction(async (manager) => {
      const result = await this.communityPostModerationPort.applyModerationAction(
        postId,
        input.action,
        now,
        manager,
      );

      const savedDecision = await this.moderationDecisionRepository.createAndSave(
        {
          targetType: MODERATION_TARGET_TYPE.COMMUNITY_POST,
          targetId: postId,
          moderatorId: moderator.id,
          action: input.action,
          previousStatus: result.previousStatus,
          nextStatus: result.nextStatus,
          reason: input.reason ?? null,
        },
        manager,
      );

      return { decision: savedDecision, transition: result };
    });

    await this.emitAudit({
      actorId: moderator.id,
      actorRole: moderator.role,
      action:
        input.action === MODERATION_DECISION_ACTION.FLAG
          ? DOMAIN_EVENT.COMMUNITY_POST_FLAGGED
          : DOMAIN_EVENT.COMMUNITY_POST_MODERATED,
      targetType: MODERATION_TARGET_TYPE.COMMUNITY_POST,
      targetId: postId,
      correlationId,
      metadata: {
        decisionId: decision.id,
        moderationAction: input.action,
        previousStatus: transition.previousStatus,
        nextStatus: transition.nextStatus,
        reason: decision.reason,
      },
      occurredAt: now,
    });

    return this.moderationMapper.toDecisionResponse(decision);
  }

  public async listPostDecisions(postId: number): Promise<ModerationDecisionResponse[]> {
    const exists = await this.communityPostModerationPort.existsById(postId);
    if (!exists) {
      throw new NotFoundException('Community post not found.');
    }

    const decisions = await this.moderationDecisionRepository.findByTarget(
      MODERATION_TARGET_TYPE.COMMUNITY_POST,
      postId,
    );
    return decisions.map((decision) => this.moderationMapper.toDecisionResponse(decision));
  }

  public async createAbuseReport(
    input: CreateAbuseReportRequest,
    reporter: AuthenticatedUser | undefined,
    ipAddress: string | null,
    correlationId: string | null,
  ): Promise<AbuseReportResponse> {
    if (input.targetType === MODERATION_TARGET_TYPE.COMMUNITY_POST) {
      const exists = await this.communityPostModerationPort.existsById(input.targetId);
      if (!exists) {
        throw new NotFoundException('Reported community post not found.');
      }
    }

    const now = new Date();
    const created = await this.abuseReportRepository.createAndSave({
      targetType: input.targetType,
      targetId: input.targetId,
      reporterId: reporter?.id ?? null,
      reporterIpHash: hashIpAddress(ipAddress),
      reason: input.reason,
      details: input.details ?? null,
    });

    await this.emitAudit({
      actorId: reporter?.id ?? null,
      actorRole: reporter?.role ?? null,
      action: DOMAIN_EVENT.ABUSE_REPORT_CREATED,
      targetType: input.targetType,
      targetId: input.targetId,
      correlationId,
      metadata: {
        reportId: created.id,
        reason: created.reason,
      },
      occurredAt: now,
    });

    return this.moderationMapper.toAbuseReportResponse(created);
  }

  public async listAbuseReports(
    query: ListAbuseReportsQuery,
  ): Promise<PaginatedResult<AbuseReportResponse>> {
    const { items, total } = await this.abuseReportRepository.findPaginated(query);
    return createPaginatedResult(
      items.map((item) => this.moderationMapper.toAbuseReportResponse(item)),
      total,
      query,
    );
  }

  public async reviewAbuseReport(
    reportId: number,
    moderator: AuthenticatedUser,
    input: ReviewAbuseReportRequest,
    correlationId: string | null,
  ): Promise<AbuseReportResponse> {
    const now = new Date();
    const saved = await this.dataSource.transaction(async (manager) => {
      const report = await this.abuseReportRepository.findById(reportId, manager);
      if (!report) {
        throw new NotFoundException('Abuse report not found.');
      }

      if (
        report.status === ABUSE_REPORT_STATUS.RESOLVED_ACTION_TAKEN ||
        report.status === ABUSE_REPORT_STATUS.DISMISSED
      ) {
        throw new ConflictException(
          `Abuse report is already finalized in status '${report.status}'.`,
        );
      }

      report.status = input.status;
      report.reviewedById = moderator.id;
      report.reviewedAt = now;
      report.resolutionNote = input.resolutionNote ?? null;

      if (input.flagTargetPost && report.targetType === MODERATION_TARGET_TYPE.COMMUNITY_POST) {
        const transition = await this.communityPostModerationPort.applyModerationAction(
          report.targetId,
          MODERATION_DECISION_ACTION.FLAG,
          now,
          manager,
        );

        await this.moderationDecisionRepository.createAndSave(
          {
            targetType: MODERATION_TARGET_TYPE.COMMUNITY_POST,
            targetId: report.targetId,
            moderatorId: moderator.id,
            action: MODERATION_DECISION_ACTION.FLAG,
            previousStatus: transition.previousStatus,
            nextStatus: transition.nextStatus,
            reason: input.resolutionNote ?? `Flagged via abuse report #${report.id}`,
          },
          manager,
        );
      }

      return this.abuseReportRepository.save(report, manager);
    });

    await this.emitAudit({
      actorId: moderator.id,
      actorRole: moderator.role,
      action: DOMAIN_EVENT.ABUSE_REPORT_REVIEWED,
      targetType: saved.targetType,
      targetId: saved.targetId,
      correlationId,
      metadata: {
        reportId: saved.id,
        status: saved.status,
        flagTargetPost: input.flagTargetPost,
        resolutionNote: saved.resolutionNote,
      },
      occurredAt: now,
    });

    return this.moderationMapper.toAbuseReportResponse(saved);
  }

  public async listAuditLogs(
    query: ListAuditLogsQuery,
  ): Promise<PaginatedResult<AuditLogResponse>> {
    const { items, total } = await this.auditLogRepository.findPaginated(query);
    return createPaginatedResult(
      items.map((item) => this.moderationMapper.toAuditLogResponse(item)),
      total,
      query,
    );
  }

  private async emitAudit(payload: AuditLogEventPayload): Promise<void> {
    await this.eventEmitter.emitAsync(DOMAIN_EVENT.AUDIT_LOG_RECORD, payload);
  }
}
