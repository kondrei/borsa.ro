import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DirectoryModule } from '../directory/directory.module.js';
import { MediaModule } from '../media/media.module.js';
import { EventTranslationEntity } from './entities/event-translation.entity.js';
import { EventEntity } from './entities/event.entity.js';
import { EventsController } from './events.controller.js';
import { EventsMapper } from './events.mapper.js';
import { EventsService } from './events.service.js';
import { EventOwnershipPolicy } from './policies/event-ownership.policy.js';
import { EventRepository } from './repositories/event.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([EventEntity, EventTranslationEntity]),
    DirectoryModule,
    MediaModule,
  ],
  controllers: [EventsController],
  providers: [EventRepository, EventsMapper, EventOwnershipPolicy, EventsService],
})
export class EventsModule {}
