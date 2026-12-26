import { ARTICLE_STATUS, type ArticleStatus } from '@borsa/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  type Relation,
  VersionColumn,
} from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { ArticleTranslationEntity } from './article-translation.entity.js';
import { CategoryEntity } from './category.entity.js';
import { SlugRedirectEntity } from './slug-redirect.entity.js';
import { TagEntity } from './tag.entity.js';

@Entity({ name: 'articles' })
@Index('UQ_articles_slug', ['slug'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_articles_status_published_at', ['status', 'publishedAt'])
@Index('IDX_articles_author_id', ['authorId'])
@Index('IDX_articles_category_id', ['categoryId'])
export class ArticleEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  public slug!: string;

  @Column({ type: 'varchar', length: 32, default: ARTICLE_STATUS.DRAFT })
  public status!: ArticleStatus;

  @Column({ name: 'author_id', type: 'integer' })
  public authorId!: number;

  @Column({ name: 'category_id', type: 'integer', nullable: true })
  public categoryId!: number | null;

  @Column({ name: 'cover_media_id', type: 'integer', nullable: true })
  public coverMediaId!: number | null;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  public publishedAt!: Date | null;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  public archivedAt!: Date | null;

  @VersionColumn({ name: 'version', type: 'int', default: 1 })
  public version!: number;

  @ManyToOne(() => CategoryEntity, (category) => category.articles, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  public category?: Relation<CategoryEntity | null>;

  @OneToMany(() => ArticleTranslationEntity, (translation) => translation.article)
  public translations?: Relation<ArticleTranslationEntity[]>;

  @OneToMany(() => SlugRedirectEntity, (redirect) => redirect.article)
  public slugRedirects?: Relation<SlugRedirectEntity[]>;

  @ManyToMany(() => TagEntity, (tag) => tag.articles)
  @JoinTable({
    name: 'article_tags',
    joinColumn: { name: 'article_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  public tags?: Relation<TagEntity[]>;
}
