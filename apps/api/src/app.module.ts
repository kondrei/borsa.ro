import { Module } from '@nestjs/common';
import { AppConfigModule } from './core/config/config.module.js';
import { DatabaseModule } from './core/database/database.module.js';
import { HealthModule } from './core/health/health.module.js';
import { LoggingModule } from './core/logging/logging.module.js';
import { SecurityModule } from './core/security/security.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ContentModule } from './modules/content/content.module.js';
import { DirectoryModule } from './modules/directory/directory.module.js';
import { MediaModule } from './modules/media/media.module.js';

@Module({
  imports: [
    AppConfigModule,
    LoggingModule,
    DatabaseModule,
    SecurityModule,
    HealthModule,
    AuthModule,
    MediaModule,
    ContentModule,
    DirectoryModule,
  ],
})
export class AppModule {}
