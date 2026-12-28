import { type ExecutionContext, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppConfigService } from '../config/app-config.service.js';
import { ProxyAwareThrottlerGuard } from './proxy-throttler.guard.js';

interface ThrottleHttpRequest {
  readonly originalUrl?: string;
  readonly path?: string;
  readonly url?: string;
  readonly headers?: Readonly<Record<string, string | string[] | undefined>>;
}

function extractRequestPath(context: ExecutionContext): string {
  const req = context.switchToHttp().getRequest<ThrottleHttpRequest>();
  const raw = req.originalUrl ?? req.path ?? req.url ?? '';
  const queryIndex = raw.indexOf('?');
  return queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
}

function hasAuthorizationHeader(context: ExecutionContext): boolean {
  const req = context.switchToHttp().getRequest<ThrottleHttpRequest>();
  const auth = req.headers?.['authorization'];
  return typeof auth === 'string' && auth.trim().length > 0;
}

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
            skipIf: (context: ExecutionContext): boolean => {
              const path = extractRequestPath(context);
              if (path.startsWith('/api/v1/billing/webhooks/')) {
                return true;
              }
              return hasAuthorizationHeader(context);
            },
          },
          {
            name: 'auth',
            ttl: config.throttleAuth.ttl,
            limit: config.throttleAuth.limit,
            skipIf: (context: ExecutionContext): boolean => {
              const path = extractRequestPath(context);
              return !path.startsWith('/api/v1/auth/');
            },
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
