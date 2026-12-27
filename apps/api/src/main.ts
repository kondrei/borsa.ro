import 'dotenv/config';
import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { parseEnv } from './core/config/env.schema.js';

async function bootstrap(): Promise<void> {
  // Fail-fast env validation before loading or instantiating the Nest container
  parseEnv(process.env);

  const [{ NestFactory }, { configureApp }, { AppModule }, { AppConfigService }] =
    await Promise.all([
      import('@nestjs/core'),
      import('./app.bootstrap.js'),
      import('./app.module.js'),
      import('./core/config/app-config.service.js'),
    ]);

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
