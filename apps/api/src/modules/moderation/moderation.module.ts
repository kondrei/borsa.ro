import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunityModule } from '../community/community.module.js';
import { AbuseReportEntity } from './entities/abuse-report.entity.js';
import { AuditLogEntity } from './entities/audit-log.entity.js';
import { ModerationDecisionEntity } from './entities/moderation-decision.entity.js';
import { AuditLogListener } from './listeners/audit-log.listener.js';
import { ModerationMapper } from './mappers/moderation.mapper.js';
import { ModerationController } from './moderation.controller.js';
import { ModerationService } from './moderation.service.js';
import { AbuseReportRepository } from './repositories/abuse-report.repository.js';
import { AuditLogRepository } from './repositories/audit-log.repository.js';
import { ModerationDecisionRepository } from './repositories/moderation-decision.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ModerationDecisionEntity, AbuseReportEntity, AuditLogEntity]),
    CommunityModule,
  ],
  controllers: [ModerationController],
  providers: [
    ModerationDecisionRepository,
    AbuseReportRepository,
    AuditLogRepository,
    ModerationMapper,
    AuditLogListener,
    ModerationService,
  ],
  exports: [ModerationService],
})
export class ModerationModule {}
