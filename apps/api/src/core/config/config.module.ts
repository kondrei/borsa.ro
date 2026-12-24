import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_ENV_TOKEN, AppConfigService } from './app-config.service.js';
import { parseEnv } from './env.schema.js';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: false,
    }),
  ],
  providers: [
    {
      provide: APP_ENV_TOKEN,
      useFactory: () => parseEnv(process.env),
    },
    AppConfigService,
  ],
  exports: [AppConfigService],
})
export class AppConfigModule {}
