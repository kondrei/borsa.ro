import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { ConditionsService } from './conditions.service.js';

@Injectable()
export class ConditionsScheduler {
  private readonly logger = new Logger(ConditionsScheduler.name);

  public constructor(
    private readonly conditionsService: ConditionsService,
    private readonly config: AppConfigService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  public async handleScheduledRefresh(): Promise<void> {
    if (!this.config.conditionsSchedulerEnabled) {
      return;
    }

    try {
      await this.conditionsService.refreshAll();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Scheduled conditions refresh failed: ${message}`);
    }
  }
}
