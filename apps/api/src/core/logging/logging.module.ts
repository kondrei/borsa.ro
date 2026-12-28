import { Module } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { LoggerModule } from 'nestjs-pino';
import { AppConfigService } from '../config/app-config.service.js';
import { CORRELATION_ID_HEADER } from '../../common/middleware/correlation-id.middleware.js';

interface RequestWithId extends IncomingMessage {
  correlationId?: string;
}

@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        pinoHttp: {
          level: config.isTest ? 'silent' : config.logLevel,
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'req.headers["stripe-signature"]',
              'req.headers["x-netopia-signature"]',
              'req.headers["x-euplatesc-signature"]',
              'req.headers["x-webhook-signature"]',
              'res.headers["set-cookie"]',
              'req.body.password',
              'req.body.currentPassword',
              'req.body.newPassword',
              'req.body.refreshToken',
              'req.body.token',
              '*.password',
              '*.currentPassword',
              '*.newPassword',
              '*.passwordHash',
              '*.refreshToken',
              '*.accessToken',
              '*.token',
              '*.secret',
              '*.webhookSecret',
            ],
            remove: true,
          },
          genReqId: (req: IncomingMessage): string => {
            const typedReq = req as RequestWithId;
            if (typeof typedReq.correlationId === 'string' && typedReq.correlationId.length > 0) {
              return typedReq.correlationId;
            }
            const headerValue = req.headers[CORRELATION_ID_HEADER];
            if (typeof headerValue === 'string' && headerValue.length > 0) {
              return headerValue;
            }
            return 'unknown';
          },
          customProps: (req: IncomingMessage, _res: ServerResponse) => {
            const typedReq = req as RequestWithId;
            return {
              requestId: typedReq.correlationId ?? String(typedReq.id ?? 'unknown'),
            };
          },
          ...(config.isDevelopment
            ? {
                transport: {
                  target: 'pino-pretty',
                  options: {
                    singleLine: true,
                    colorize: true,
                  },
                },
              }
            : {}),
        },
      }),
    }),
  ],
})
export class LoggingModule {}
