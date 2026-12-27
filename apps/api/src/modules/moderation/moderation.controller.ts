import {
  type AbuseReportResponse,
  type AuditLogResponse,
  type CommunityPostDetailResponse,
  type CreateAbuseReportRequest,
  CreateAbuseReportRequestSchema,
  type CreateModerationDecisionRequest,
  CreateModerationDecisionRequestSchema,
  type IdParam,
  IdParamSchema,
  type ListAbuseReportsQuery,
  ListAbuseReportsQuerySchema,
  type ListAuditLogsQuery,
  ListAuditLogsQuerySchema,
  type ListModerationQueueQuery,
  ListModerationQueueQuerySchema,
  type ModerationDecisionResponse,
  type PaginatedResult,
  type ReviewAbuseReportRequest,
  ReviewAbuseReportRequestSchema,
  ROLE_GROUPS,
} from '@borsa/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Public, Roles } from '../../common/decorators/index.js';
import type { AuthenticatedUser, RequestWithUser } from '../../common/ports/user-read.port.js';
import { ModerationService } from './moderation.service.js';

function extractCorrelationId(request: Request): string | null {
  const header = request.header('x-request-id');
  return header ? header.slice(0, 64) : null;
}

function extractClientIp(request: Request): string | null {
  const forwardedIp = request.ips[0];
  const rawIp = forwardedIp ?? request.ip ?? request.socket.remoteAddress ?? null;
  return rawIp ? rawIp.slice(0, 64) : null;
}

@ApiTags('moderation')
@Controller('moderation')
export class ModerationController {
  public constructor(private readonly moderationService: ModerationService) {}

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('queue')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List community posts awaiting moderation review (unredacted)' })
  public listQueue(
    @Query({ schema: ListModerationQueueQuerySchema }) query: ListModerationQueueQuery,
  ): Promise<PaginatedResult<CommunityPostDetailResponse>> {
    return this.moderationService.listQueue(query);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Post('posts/:id/decisions')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record a moderation decision and transition community post status' })
  public decideOnPost(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() moderator: AuthenticatedUser,
    @Body({ schema: CreateModerationDecisionRequestSchema })
    body: CreateModerationDecisionRequest,
    @Req() request: Request,
  ): Promise<ModerationDecisionResponse> {
    return this.moderationService.decideOnPost(
      params.id,
      moderator,
      body,
      extractCorrelationId(request),
    );
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('posts/:id/decisions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List moderation decisions recorded for a community post' })
  public listPostDecisions(
    @Param({ schema: IdParamSchema }) params: IdParam,
  ): Promise<ModerationDecisionResponse[]> {
    return this.moderationService.listPostDecisions(params.id);
  }

  @Public()
  @Post('reports')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit an abuse report for a community post' })
  public createAbuseReport(
    @Body({ schema: CreateAbuseReportRequestSchema }) body: CreateAbuseReportRequest,
    @Req() request: RequestWithUser,
  ): Promise<AbuseReportResponse> {
    return this.moderationService.createAbuseReport(
      body,
      request.user,
      extractClientIp(request),
      extractCorrelationId(request),
    );
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('reports')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List abuse reports for moderation triage' })
  public listAbuseReports(
    @Query({ schema: ListAbuseReportsQuerySchema }) query: ListAbuseReportsQuery,
  ): Promise<PaginatedResult<AbuseReportResponse>> {
    return this.moderationService.listAbuseReports(query);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Patch('reports/:id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Review and resolve an abuse report' })
  public reviewAbuseReport(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() moderator: AuthenticatedUser,
    @Body({ schema: ReviewAbuseReportRequestSchema }) body: ReviewAbuseReportRequest,
    @Req() request: Request,
  ): Promise<AbuseReportResponse> {
    return this.moderationService.reviewAbuseReport(
      params.id,
      moderator,
      body,
      extractCorrelationId(request),
    );
  }

  @Roles(...ROLE_GROUPS.ADMIN_ONLY)
  @Get('audit-logs')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Query immutable domain-event audit logs (admin only)' })
  public listAuditLogs(
    @Query({ schema: ListAuditLogsQuerySchema }) query: ListAuditLogsQuery,
  ): Promise<PaginatedResult<AuditLogResponse>> {
    return this.moderationService.listAuditLogs(query);
  }
}
