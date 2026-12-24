import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NodeEnv } from '../config/env.schema.js';

export function setupOpenApi(app: INestApplication, nodeEnv: NodeEnv): void {
  if (nodeEnv !== 'development') {
    return;
  }

  const config = new DocumentBuilder()
    .setTitle('Borșa.ro API')
    .setDescription('Borșa.ro backend REST API (OpenAPI 3.0)')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs-json',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
