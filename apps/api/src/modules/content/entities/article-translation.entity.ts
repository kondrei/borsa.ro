import type { ContentLocale } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { ArticleEntity } from './article.entity.js';

@Entity({ name: 'article_translations' })
@Index('UQ_article_translations_article_locale', ['articleId', 'locale'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('IDX_article_translations_locale', ['locale'])
export class ArticleTranslationEntity extends BaseEntity {
  @Column({ name: 'article_id', type: 'integer' })
  public articleId!: number;

  @Column({ type: 'varchar', length: 8 })
  public locale!: ContentLocale;

  @Column({ type: 'varchar', length: 200 })
  public title!: string;

  @Column({ type: 'varchar', length: 600, nullable: true })
  public excerpt!: string | null;

  @Column({ type: 'text' })
  public body!: string;

  @Column({ name: 'seo_title', type: 'varchar', length: 160, nullable: true })
  public seoTitle!: string | null;

  @Column({ name: 'seo_description', type: 'varchar', length: 320, nullable: true })
  public seoDescription!: string | null;

  @ManyToOne(() => ArticleEntity, (article) => article.translations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'article_id' })
  public article?: Relation<ArticleEntity>;
}
