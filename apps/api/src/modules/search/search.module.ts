import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArticleTranslationEntity } from '../content/entities/article-translation.entity.js';
import { BusinessTranslationEntity } from '../directory/entities/business-translation.entity.js';
import { EventTranslationEntity } from '../events/entities/event-translation.entity.js';
import { SearchController } from './search.controller.js';
import { SearchMapper } from './search.mapper.js';
import { SearchRepository } from './search.repository.js';
import { SearchService } from './search.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ArticleTranslationEntity,
      BusinessTranslationEntity,
      EventTranslationEntity,
    ]),
  ],
  controllers: [SearchController],
  providers: [SearchRepository, SearchMapper, SearchService],
})
export class SearchModule {}
