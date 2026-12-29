import { Column, Entity, Index, ManyToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { ArticleEntity } from './article.entity.js';

@Entity({ name: 'tags' })
@Index('UQ_tags_slug', ['slug'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('UQ_tags_name', ['name'], { unique: true, where: '"deleted_at" IS NULL' })
export class TagEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  public slug!: string;

  @Column({ type: 'varchar', length: 80 })
  public name!: string;

  @ManyToMany(() => ArticleEntity, (article) => article.tags)
  public articles?: Relation<ArticleEntity[]>;
}
