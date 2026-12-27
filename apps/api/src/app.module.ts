import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { AppConfigModule } from './core/config/config.module.js';
import { DatabaseModule } from './core/database/database.module.js';
import { HealthModule } from './core/health/health.module.js';
import { LoggingModule } from './core/logging/logging.module.js';
import { SecurityModule } from './core/security/security.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { CommunityModule } from './modules/community/community.module.js';
import { ConditionsModule } from './modules/conditions/conditions.module.js';
import { ContentModule } from './modules/content/content.module.js';
import { DirectoryModule } from './modules/directory/directory.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { ModerationModule } from './modules/moderation/moderation.module.js';
import { NewsletterModule } from './modules/newsletter/newsletter.module.js';
import { SearchModule } from './modules/search/search.module.js';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    AppConfigModule,
    LoggingModule,
    DatabaseModule,
    SecurityModule,
    HealthModule,
    AuthModule,
    MediaModule,
    ContentModule,
    DirectoryModule,
    EventsModule,
    ConditionsModule,
    CommunityModule,
    ModerationModule,
    SearchModule,
    NewsletterModule,
    BillingModule,
  ],
})
export class AppModule {}
