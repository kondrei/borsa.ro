import { SLUG_REDIRECT_ENTITY_TYPE, type SlugRedirectEntityType } from '@borsa/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { ArticleEntity } from './article.entity.js';

@Entity({ name: 'slug_redirects' })
@Index('UQ_slug_redirects_type_from_slug', ['entityType', 'fromSlug'], { unique: true })
@Index('IDX_slug_redirects_article_id', ['articleId'])
export class SlugRedirectEntity extends BaseEntity {
  @Column({
    name: 'entity_type',
    type: 'varchar',
    length: 32,
    default: SLUG_REDIRECT_ENTITY_TYPE.ARTICLE,
  })
  public entityType!: SlugRedirectEntityType;

  @Column({ name: 'from_slug', type: 'varchar', length: 160 })
  public fromSlug!: string;

  @Column({ name: 'to_slug', type: 'varchar', length: 160 })
  public toSlug!: string;

  @Column({ name: 'article_id', type: 'integer' })
  public articleId!: number;

  @Column({ name: 'http_status', type: 'int', default: 301 })
  public httpStatus!: number;

  @ManyToOne(() => ArticleEntity, (article) => article.slugRedirects, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'article_id' })
  public article?: Relation<ArticleEntity>;
}
