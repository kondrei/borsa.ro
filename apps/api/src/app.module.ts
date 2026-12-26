import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppConfigModule } from './core/config/config.module.js';
import { DatabaseModule } from './core/database/database.module.js';
import { HealthModule } from './core/health/health.module.js';
import { LoggingModule } from './core/logging/logging.module.js';
import { SecurityModule } from './core/security/security.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConditionsModule } from './modules/conditions/conditions.module.js';
import { ContentModule } from './modules/content/content.module.js';
import { DirectoryModule } from './modules/directory/directory.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { NewsletterModule } from './modules/newsletter/newsletter.module.js';
import { SearchModule } from './modules/search/search.module.js';

@Module({
  imports: [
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
    SearchModule,
    NewsletterModule,
  ],
})
export class AppModule {}
