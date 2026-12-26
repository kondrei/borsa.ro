import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

const DIACRITIC_FROM = 'ăâîșțşţĂÂÎȘȚŞŢ';
const DIACRITIC_TO = 'aaiststAAISTST';

function buildWeightedRomanianVectorExpression(
  weightAColumn: string,
  weightBColumn: string,
  weightCColumn: string,
): string {
  return [
    `setweight(to_tsvector('romanian', translate(coalesce("${weightAColumn}", ''), '${DIACRITIC_FROM}', '${DIACRITIC_TO}')), 'A')`,
    `setweight(to_tsvector('romanian', translate(coalesce("${weightBColumn}", ''), '${DIACRITIC_FROM}', '${DIACRITIC_TO}')), 'B')`,
    `setweight(to_tsvector('romanian', translate(coalesce("${weightCColumn}", ''), '${DIACRITIC_FROM}', '${DIACRITIC_TO}')), 'C')`,
  ].join(' || ');
}

export class CreateSearchIndexesAndNewsletterTables1700000005000 implements MigrationInterface {
  public readonly name = 'CreateSearchIndexesAndNewsletterTables1700000005000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // TypeORM 1.x PostgresQueryRunner records GENERATED_COLUMN expressions in typeorm_metadata.
    // Ensure the table exists when synchronize is disabled.
    await queryRunner.createTable(
      new Table({
        name: 'typeorm_metadata',
        columns: [
          { name: 'type', type: 'varchar', isNullable: false },
          { name: 'database', type: 'varchar', isNullable: true },
          { name: 'schema', type: 'varchar', isNullable: true },
          { name: 'table', type: 'varchar', isNullable: true },
          { name: 'name', type: 'varchar', isNullable: true },
          { name: 'value', type: 'text', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.addColumn(
      'article_translations',
      new TableColumn({
        name: 'search_vector',
        type: 'tsvector',
        generatedType: 'STORED',
        asExpression: buildWeightedRomanianVectorExpression('title', 'excerpt', 'body'),
        isNullable: false,
      }),
    );

    await queryRunner.createIndex(
      'article_translations',
      new TableIndex({
        name: 'IDX_article_translations_search_vector',
        columnNames: ['search_vector'],
        type: 'gin',
        where: '"deleted_at" IS NULL',
      }),
    );

    await queryRunner.addColumn(
      'business_translations',
      new TableColumn({
        name: 'search_vector',
        type: 'tsvector',
        generatedType: 'STORED',
        asExpression: buildWeightedRomanianVectorExpression(
          'name',
          'short_description',
          'description',
        ),
        isNullable: false,
      }),
    );

    await queryRunner.createIndex(
      'business_translations',
      new TableIndex({
        name: 'IDX_business_translations_search_vector',
        columnNames: ['search_vector'],
        type: 'gin',
        where: '"deleted_at" IS NULL',
      }),
    );

    await queryRunner.addColumn(
      'event_translations',
      new TableColumn({
        name: 'search_vector',
        type: 'tsvector',
        generatedType: 'STORED',
        asExpression: buildWeightedRomanianVectorExpression('title', 'summary', 'description'),
        isNullable: false,
      }),
    );

    await queryRunner.createIndex(
      'event_translations',
      new TableIndex({
        name: 'IDX_event_translations_search_vector',
        columnNames: ['search_vector'],
        type: 'gin',
        where: '"deleted_at" IS NULL',
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'subscribers',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'email', type: 'varchar', length: '320', isNullable: false },
          { name: 'locale', type: 'varchar', length: '8', default: "'ro'", isNullable: false },
          {
            name: 'status',
            type: 'varchar',
            length: '32',
            default: "'pending_confirmation'",
            isNullable: false,
          },
          { name: 'consent_source', type: 'varchar', length: '64', isNullable: false },
          { name: 'consent_given_at', type: 'timestamptz', isNullable: false },
          { name: 'confirmed_at', type: 'timestamptz', isNullable: true },
          { name: 'unsubscribed_at', type: 'timestamptz', isNullable: true },
          { name: 'confirm_token_hash', type: 'varchar', length: '128', isNullable: true },
          { name: 'confirm_token_expires_at', type: 'timestamptz', isNullable: true },
          { name: 'unsubscribe_token_hash', type: 'varchar', length: '128', isNullable: false },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_subscribers_locale',
            expression: "locale IN ('ro', 'en', 'it')",
          }),
          new TableCheck({
            name: 'CHK_subscribers_status',
            expression: "status IN ('pending_confirmation', 'confirmed', 'unsubscribed')",
          }),
          new TableCheck({
            name: 'CHK_subscribers_consent_source',
            expression:
              "consent_source IN ('homepage_footer', 'article_inline', 'events_page', 'directory_page', 'api')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createIndices('subscribers', [
      new TableIndex({
        name: 'UQ_subscribers_email',
        columnNames: ['email'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'UQ_subscribers_unsubscribe_token_hash',
        columnNames: ['unsubscribe_token_hash'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_subscribers_status',
        columnNames: ['status'],
      }),
      new TableIndex({
        name: 'IDX_subscribers_confirm_token_hash',
        columnNames: ['confirm_token_hash'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'newsletter_preferences',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'subscriber_id', type: 'integer', isNullable: false },
          { name: 'topic', type: 'varchar', length: '32', isNullable: false },
          { name: 'enabled', type: 'boolean', default: true, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_newsletter_preferences_topic',
            expression:
              "topic IN ('weekly_digest', 'events_weekend', 'conditions_alerts', 'local_deals')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'newsletter_preferences',
      new TableForeignKey({
        name: 'FK_newsletter_preferences_subscriber_id',
        columnNames: ['subscriber_id'],
        referencedTableName: 'subscribers',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndices('newsletter_preferences', [
      new TableIndex({
        name: 'UQ_newsletter_preferences_subscriber_topic',
        columnNames: ['subscriber_id', 'topic'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_newsletter_preferences_topic_enabled',
        columnNames: ['topic', 'enabled'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('newsletter_preferences', true, true, true);
    await queryRunner.dropTable('subscribers', true, true, true);

    await queryRunner.dropIndex('event_translations', 'IDX_event_translations_search_vector');
    await queryRunner.dropColumn('event_translations', 'search_vector');

    await queryRunner.dropIndex('business_translations', 'IDX_business_translations_search_vector');
    await queryRunner.dropColumn('business_translations', 'search_vector');

    await queryRunner.dropIndex('article_translations', 'IDX_article_translations_search_vector');
    await queryRunner.dropColumn('article_translations', 'search_vector');
  }
}
