import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../core/database/base.entity.js';
import { ArticleEntity } from './article.entity.js';

@Entity({ name: 'categories' })
@Index('UQ_categories_slug', ['slug'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('UQ_categories_name_ro', ['nameRo'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_categories_sort_order', ['sortOrder'])
export class CategoryEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  public slug!: string;

  @Column({ name: 'name_ro', type: 'varchar', length: 120 })
  public nameRo!: string;

  @Column({ name: 'name_en', type: 'varchar', length: 120, nullable: true })
  public nameEn!: string | null;

  @Column({ name: 'name_it', type: 'varchar', length: 120, nullable: true })
  public nameIt!: string | null;

  @Column({ name: 'description_ro', type: 'varchar', length: 500, nullable: true })
  public descriptionRo!: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  public sortOrder!: number;

  @OneToMany(() => ArticleEntity, (article) => article.category)
  public articles?: Relation<ArticleEntity[]>;
}
