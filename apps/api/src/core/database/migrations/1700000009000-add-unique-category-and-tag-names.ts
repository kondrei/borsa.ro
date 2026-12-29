import { type MigrationInterface, type QueryRunner, TableIndex } from 'typeorm';

interface CategoryNameRow {
  readonly id: number;
  readonly name_ro: string;
}

interface TagNameRow {
  readonly id: number;
  readonly name: string;
}

interface ArticleTagRow {
  readonly article_id: number;
}

export class AddUniqueCategoryAndTagNames1700000009000 implements MigrationInterface {
  public readonly name = 'AddUniqueCategoryAndTagNames1700000009000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.deduplicateCategories(queryRunner);
    await this.deduplicateTags(queryRunner);

    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'UQ_categories_name_ro',
        columnNames: ['name_ro'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );

    await queryRunner.createIndex(
      'tags',
      new TableIndex({
        name: 'UQ_tags_name',
        columnNames: ['name'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('tags', 'UQ_tags_name');
    await queryRunner.dropIndex('categories', 'UQ_categories_name_ro');
  }

  private async deduplicateCategories(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.manager
      .createQueryBuilder()
      .select('c.id', 'id')
      .addSelect('c.name_ro', 'name_ro')
      .from('categories', 'c')
      .where('c.deleted_at IS NULL')
      .orderBy('c.id', 'ASC')
      .getRawMany<CategoryNameRow>();

    const keptByName = new Map<string, number>();
    const duplicateToKept: Array<{ readonly dupId: number; readonly keptId: number }> = [];

    for (const row of rows) {
      const id = Number(row.id);
      const existingKeptId = keptByName.get(row.name_ro);
      if (existingKeptId === undefined) {
        keptByName.set(row.name_ro, id);
      } else {
        duplicateToKept.push({ dupId: id, keptId: existingKeptId });
      }
    }

    if (duplicateToKept.length === 0) {
      return;
    }

    for (const { dupId, keptId } of duplicateToKept) {
      await queryRunner.manager
        .createQueryBuilder()
        .update('articles')
        .set({ categoryId: keptId })
        .where('category_id = :dupId', { dupId })
        .execute();
    }

    await queryRunner.manager
      .createQueryBuilder()
      .update('categories')
      .set({ deletedAt: () => 'now()' })
      .where('id IN (:...ids)', { ids: duplicateToKept.map((item) => item.dupId) })
      .execute();
  }

  private async deduplicateTags(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.manager
      .createQueryBuilder()
      .select('t.id', 'id')
      .addSelect('t.name', 'name')
      .from('tags', 't')
      .where('t.deleted_at IS NULL')
      .orderBy('t.id', 'ASC')
      .getRawMany<TagNameRow>();

    const keptByName = new Map<string, number>();
    const duplicateToKept: Array<{ readonly dupId: number; readonly keptId: number }> = [];

    for (const row of rows) {
      const id = Number(row.id);
      const existingKeptId = keptByName.get(row.name);
      if (existingKeptId === undefined) {
        keptByName.set(row.name, id);
      } else {
        duplicateToKept.push({ dupId: id, keptId: existingKeptId });
      }
    }

    if (duplicateToKept.length === 0) {
      return;
    }

    for (const { dupId, keptId } of duplicateToKept) {
      const linkedArticles = await queryRunner.manager
        .createQueryBuilder()
        .select('at.article_id', 'article_id')
        .from('article_tags', 'at')
        .where('at.tag_id = :dupId', { dupId })
        .getRawMany<ArticleTagRow>();

      if (linkedArticles.length > 0) {
        await queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into('article_tags')
          .values(
            linkedArticles.map((row) => ({
              article_id: Number(row.article_id),
              tag_id: keptId,
            })),
          )
          .orIgnore()
          .execute();

        await queryRunner.manager
          .createQueryBuilder()
          .delete()
          .from('article_tags')
          .where('tag_id = :dupId', { dupId })
          .execute();
      }
    }

    await queryRunner.manager
      .createQueryBuilder()
      .update('tags')
      .set({ deletedAt: () => 'now()' })
      .where('id IN (:...ids)', { ids: duplicateToKept.map((item) => item.dupId) })
      .execute();
  }
}
