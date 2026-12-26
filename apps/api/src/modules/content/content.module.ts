import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module.js';
import { ArticlesController } from './articles.controller.js';
import { ArticlesService } from './articles.service.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { ContentMapper } from './content.mapper.js';
import { ArticleTranslationEntity } from './entities/article-translation.entity.js';
import { ArticleEntity } from './entities/article.entity.js';
import { CategoryEntity } from './entities/category.entity.js';
import { SlugRedirectEntity } from './entities/slug-redirect.entity.js';
import { TagEntity } from './entities/tag.entity.js';
import { ArticleOwnershipPolicy } from './policies/article-ownership.policy.js';
import { ArticleRepository } from './repositories/article.repository.js';
import { CategoryRepository } from './repositories/category.repository.js';
import { SlugRedirectRepository } from './repositories/slug-redirect.repository.js';
import { TagRepository } from './repositories/tag.repository.js';
import { TagsController } from './tags.controller.js';
import { TagsService } from './tags.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CategoryEntity,
      TagEntity,
      ArticleEntity,
      ArticleTranslationEntity,
      SlugRedirectEntity,
    ]),
    MediaModule,
  ],
  controllers: [CategoriesController, TagsController, ArticlesController],
  providers: [
    CategoryRepository,
    TagRepository,
    ArticleRepository,
    SlugRedirectRepository,
    ContentMapper,
    ArticleOwnershipPolicy,
    CategoriesService,
    TagsService,
    ArticlesService,
  ],
})
export class ContentModule {}
