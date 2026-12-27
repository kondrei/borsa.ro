import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateContentAndMediaTables1700000002000 implements MigrationInterface {
  public readonly name = 'CreateContentAndMediaTables1700000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'media_assets',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'owner_id', type: 'integer', isNullable: false },
          { name: 'storage_key', type: 'varchar', length: '512', isNullable: false },
          { name: 'bucket', type: 'varchar', length: '128', isNullable: false },
          { name: 'original_filename', type: 'varchar', length: '255', isNullable: false },
          { name: 'mime_type', type: 'varchar', length: '128', isNullable: false },
          { name: 'size_bytes', type: 'int', isNullable: false },
          { name: 'width', type: 'int', isNullable: true },
          { name: 'height', type: 'int', isNullable: true },
          { name: 'alt_text', type: 'varchar', length: '300', isNullable: true },
          { name: 'public_url', type: 'varchar', length: '1024', isNullable: false },
          {
            name: 'status',
            type: 'varchar',
            length: '32',
            default: "'pending'",
            isNullable: false,
          },
          { name: 'confirmed_at', type: 'timestamptz', isNullable: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_media_assets_status',
            expression: "status IN ('pending', 'ready', 'failed')",
          }),
          new TableCheck({
            name: 'CHK_media_assets_size_bytes',
            expression: 'size_bytes > 0',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'media_assets',
      new TableForeignKey({
        name: 'FK_media_assets_owner_id',
        columnNames: ['owner_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'media_assets',
      new TableIndex({
        name: 'UQ_media_assets_storage_key',
        columnNames: ['storage_key'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'media_assets',
      new TableIndex({ name: 'IDX_media_assets_owner_id', columnNames: ['owner_id'] }),
    );
    await queryRunner.createIndex(
      'media_assets',
      new TableIndex({ name: 'IDX_media_assets_status', columnNames: ['status'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'categories',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'slug', type: 'varchar', length: '160', isNullable: false },
          { name: 'name_ro', type: 'varchar', length: '120', isNullable: false },
          { name: 'name_en', type: 'varchar', length: '120', isNullable: true },
          { name: 'name_it', type: 'varchar', length: '120', isNullable: true },
          { name: 'description_ro', type: 'varchar', length: '500', isNullable: true },
          { name: 'sort_order', type: 'int', default: 0, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'UQ_categories_slug',
        columnNames: ['slug'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'categories',
      new TableIndex({ name: 'IDX_categories_sort_order', columnNames: ['sort_order'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'tags',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'slug', type: 'varchar', length: '160', isNullable: false },
          { name: 'name', type: 'varchar', length: '80', isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'tags',
      new TableIndex({
        name: 'UQ_tags_slug',
        columnNames: ['slug'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'articles',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'slug', type: 'varchar', length: '160', isNullable: false },
          { name: 'status', type: 'varchar', length: '32', default: "'draft'", isNullable: false },
          { name: 'author_id', type: 'integer', isNullable: false },
          { name: 'category_id', type: 'integer', isNullable: true },
          { name: 'cover_media_id', type: 'integer', isNullable: true },
          { name: 'published_at', type: 'timestamptz', isNullable: true },
          { name: 'archived_at', type: 'timestamptz', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_articles_status',
            expression: "status IN ('draft', 'published', 'archived')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('articles', [
      new TableForeignKey({
        name: 'FK_articles_author_id',
        columnNames: ['author_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
      new TableForeignKey({
        name: 'FK_articles_category_id',
        columnNames: ['category_id'],
        referencedTableName: 'categories',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_articles_cover_media_id',
        columnNames: ['cover_media_id'],
        referencedTableName: 'media_assets',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndex(
      'articles',
      new TableIndex({
        name: 'UQ_articles_slug',
        columnNames: ['slug'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'articles',
      new TableIndex({
        name: 'IDX_articles_status_published_at',
        columnNames: ['status', 'published_at'],
      }),
    );
    await queryRunner.createIndex(
      'articles',
      new TableIndex({ name: 'IDX_articles_author_id', columnNames: ['author_id'] }),
    );
    await queryRunner.createIndex(
      'articles',
      new TableIndex({ name: 'IDX_articles_category_id', columnNames: ['category_id'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'article_translations',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'article_id', type: 'integer', isNullable: false },
          { name: 'locale', type: 'varchar', length: '8', isNullable: false },
          { name: 'title', type: 'varchar', length: '200', isNullable: false },
          { name: 'excerpt', type: 'varchar', length: '600', isNullable: true },
          { name: 'body', type: 'text', isNullable: false },
          { name: 'seo_title', type: 'varchar', length: '160', isNullable: true },
          { name: 'seo_description', type: 'varchar', length: '320', isNullable: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_article_translations_locale',
            expression: "locale IN ('ro', 'en', 'it')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'article_translations',
      new TableForeignKey({
        name: 'FK_article_translations_article_id',
        columnNames: ['article_id'],
        referencedTableName: 'articles',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'article_translations',
      new TableIndex({
        name: 'UQ_article_translations_article_locale',
        columnNames: ['article_id', 'locale'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'article_translations',
      new TableIndex({ name: 'IDX_article_translations_locale', columnNames: ['locale'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'article_tags',
        columns: [
          { name: 'article_id', type: 'integer', isPrimary: true },
          { name: 'tag_id', type: 'integer', isPrimary: true },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('article_tags', [
      new TableForeignKey({
        name: 'FK_article_tags_article_id',
        columnNames: ['article_id'],
        referencedTableName: 'articles',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_article_tags_tag_id',
        columnNames: ['tag_id'],
        referencedTableName: 'tags',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);

    await queryRunner.createIndex(
      'article_tags',
      new TableIndex({ name: 'IDX_article_tags_tag_id', columnNames: ['tag_id'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'slug_redirects',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          {
            name: 'entity_type',
            type: 'varchar',
            length: '32',
            default: "'article'",
            isNullable: false,
          },
          { name: 'from_slug', type: 'varchar', length: '160', isNullable: false },
          { name: 'to_slug', type: 'varchar', length: '160', isNullable: false },
          { name: 'article_id', type: 'integer', isNullable: false },
          { name: 'http_status', type: 'int', default: 301, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_slug_redirects_entity_type',
            expression: "entity_type IN ('article')",
          }),
          new TableCheck({
            name: 'CHK_slug_redirects_http_status',
            expression: 'http_status IN (301, 308)',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'slug_redirects',
      new TableForeignKey({
        name: 'FK_slug_redirects_article_id',
        columnNames: ['article_id'],
        referencedTableName: 'articles',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'slug_redirects',
      new TableIndex({
        name: 'UQ_slug_redirects_type_from_slug',
        columnNames: ['entity_type', 'from_slug'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'slug_redirects',
      new TableIndex({ name: 'IDX_slug_redirects_article_id', columnNames: ['article_id'] }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('slug_redirects', true, true, true);
    await queryRunner.dropTable('article_tags', true, true, true);
    await queryRunner.dropTable('article_translations', true, true, true);
    await queryRunner.dropTable('articles', true, true, true);
    await queryRunner.dropTable('tags', true, true, true);
    await queryRunner.dropTable('categories', true, true, true);
    await queryRunner.dropTable('media_assets', true, true, true);
  }
}
