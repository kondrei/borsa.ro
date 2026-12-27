import 'reflect-metadata';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { configureApp } from '../../app.bootstrap.js';
import { AppModule } from '../../app.module.js';

async function exportOpenApi(): Promise<void> {
  process.env['NODE_ENV'] = 'development';

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    bufferLogs: true,
    logger: false,
  });

  configureApp(app);
  await app.init();

  try {
    const config = new DocumentBuilder()
      .setTitle('Borșa.ro API')
      .setDescription('Borșa.ro backend REST API (OpenAPI 3.0)')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    const outputPath = path.resolve(currentDir, '../../../../../docs/openapi.json');

    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');

    const pathCount = Object.keys(document.paths ?? {}).length;
    process.stdout.write(
      `${JSON.stringify({
        event: 'openapi.exported',
        outputPath,
        openapi: document.openapi,
        title: document.info.title,
        version: document.info.version,
        pathCount,
      })}\n`,
    );
  } finally {
    await app.close();
  }
}

exportOpenApi().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown OpenAPI export failure';
  process.stderr.write(`${JSON.stringify({ event: 'openapi.export_failed', message })}\n`);
  process.exit(1);
});
