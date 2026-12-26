import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MAIL_PROVIDER_PORT } from '../../common/ports/mail-provider.port.js';
import { LocalMockMailProviderAdapter } from './adapters/local-mock-mail-provider.adapter.js';
import { NewsletterPreferenceEntity } from './entities/newsletter-preference.entity.js';
import { SubscriberEntity } from './entities/subscriber.entity.js';
import { NewsletterController } from './newsletter.controller.js';
import { NewsletterMapper } from './newsletter.mapper.js';
import { NewsletterService } from './newsletter.service.js';
import { SubscriberRepository } from './repositories/subscriber.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([SubscriberEntity, NewsletterPreferenceEntity])],
  controllers: [NewsletterController],
  providers: [
    LocalMockMailProviderAdapter,
    {
      provide: MAIL_PROVIDER_PORT,
      useExisting: LocalMockMailProviderAdapter,
    },
    SubscriberRepository,
    NewsletterMapper,
    NewsletterService,
  ],
  exports: [MAIL_PROVIDER_PORT],
})
export class NewsletterModule {}
