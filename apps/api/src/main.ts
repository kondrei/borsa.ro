import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { configureApp } from './app.bootstrap.js';
import { AppModule } from './app.module.js';
import { AppConfigService } from './core/config/app-config.service.js';
import { parseEnv } from './core/config/env.schema.js';

async function bootstrap(): Promise<void> {
  // Fail-fast env validation before instantiating Nest container
  parseEnv(process.env);

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });

  configureApp(app);

  const config = app.get(AppConfigService);
  app.enableShutdownHooks();

  await app.listen(config.port);
}

bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Fatal bootstrap error';
  process.stderr.write(`${JSON.stringify({ event: 'bootstrap.failed', message })}\n`);
  process.exit(1);
});
