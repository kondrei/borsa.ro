import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import express from 'express';
import { Logger } from 'nestjs-pino';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor.js';
import { correlationIdMiddleware } from './common/middleware/correlation-id.middleware.js';
import { AppConfigService } from './core/config/app-config.service.js';
import { setupOpenApi } from './core/openapi/openapi.setup.js';
import {
  JSON_BODY_LIMIT,
  buildCorsOptions,
  createSecurityHeadersMiddleware,
} from './core/security/security.config.js';

export function configureApp(app: NestExpressApplication): void {
  const config = app.get(AppConfigService);

  app.useLogger(app.get(Logger));
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(createSecurityHeadersMiddleware(config.nodeEnv));
  app.enableCors(buildCorsOptions(config.corsOrigins));
  app.use(correlationIdMiddleware);

  app.use(
    express.json({
      limit: JSON_BODY_LIMIT,
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      },
    }),
  );
  app.use(express.urlencoded({ extended: true, limit: JSON_BODY_LIMIT }));

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalInterceptors(new TimeoutInterceptor(config));
  app.useGlobalFilters(new HttpExceptionFilter());

  setupOpenApi(app, config.nodeEnv);
}
