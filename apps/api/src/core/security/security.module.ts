import { Module } from '@nestjs/common';
import { AppThrottlerModule } from './throttler.module.js';

@Module({
  imports: [AppThrottlerModule],
})
export class SecurityModule {}
