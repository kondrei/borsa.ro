import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppConfigService } from '../config/app-config.service.js';
import { ProxyAwareThrottlerGuard } from './proxy-throttler.guard.js';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        throttlers: [
          {
            name: 'default',
            ttl: config.throttleDefault.ttl,
            limit: config.throttleDefault.limit,
          },
          {
            name: 'public',
            ttl: config.throttlePublic.ttl,
            limit: config.throttlePublic.limit,
          },
          {
            name: 'auth',
            ttl: config.throttleAuth.ttl,
            limit: config.throttleAuth.limit,
          },
        ],
      }),
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ProxyAwareThrottlerGuard,
    },
  ],
})
export class AppThrottlerModule {}
