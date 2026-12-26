import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateEventsAndConditionsTables1700000004000 implements MigrationInterface {
  public readonly name = 'CreateEventsAndConditionsTables1700000004000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'events',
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
          { name: 'category', type: 'varchar', length: '32', isNullable: false },
          { name: 'status', type: 'varchar', length: '32', default: "'draft'", isNullable: false },
          { name: 'organizer_id', type: 'integer', isNullable: false },
          { name: 'place_id', type: 'integer', isNullable: true },
          { name: 'cover_media_id', type: 'integer', isNullable: true },
          { name: 'starts_at', type: 'timestamptz', isNullable: false },
          { name: 'ends_at', type: 'timestamptz', isNullable: false },
          { name: 'is_all_day', type: 'boolean', default: false, isNullable: false },
          { name: 'is_featured', type: 'boolean', default: false, isNullable: false },
          { name: 'venue_name', type: 'varchar', length: '160', isNullable: true },
          { name: 'venue_address', type: 'varchar', length: '255', isNullable: true },
          { name: 'latitude', type: 'double precision', isNullable: true },
          { name: 'longitude', type: 'double precision', isNullable: true },
          { name: 'ticket_url', type: 'varchar', length: '500', isNullable: true },
          { name: 'published_at', type: 'timestamptz', isNullable: true },
          { name: 'cancelled_at', type: 'timestamptz', isNullable: true },
          { name: 'archived_at', type: 'timestamptz', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_events_category',
            expression:
              "category IN ('festival', 'concert', 'sport', 'cultural', 'market', 'community', 'guided_tour', 'other')",
          }),
          new TableCheck({
            name: 'CHK_events_status',
            expression: "status IN ('draft', 'published', 'cancelled', 'archived')",
          }),
          new TableCheck({
            name: 'CHK_events_time_range',
            expression: 'ends_at >= starts_at',
          }),
          new TableCheck({
            name: 'CHK_events_latitude',
            expression: 'latitude IS NULL OR (latitude >= -90 AND latitude <= 90)',
          }),
          new TableCheck({
            name: 'CHK_events_longitude',
            expression: 'longitude IS NULL OR (longitude >= -180 AND longitude <= 180)',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('events', [
      new TableForeignKey({
        name: 'FK_events_organizer_id',
        columnNames: ['organizer_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
      new TableForeignKey({
        name: 'FK_events_place_id',
        columnNames: ['place_id'],
        referencedTableName: 'places',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_events_cover_media_id',
        columnNames: ['cover_media_id'],
        referencedTableName: 'media_assets',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndices('events', [
      new TableIndex({
        name: 'UQ_events_slug',
        columnNames: ['slug'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_events_status_starts_at',
        columnNames: ['status', 'starts_at'],
      }),
      new TableIndex({ name: 'IDX_events_category', columnNames: ['category'] }),
      new TableIndex({ name: 'IDX_events_organizer_id', columnNames: ['organizer_id'] }),
      new TableIndex({ name: 'IDX_events_place_id', columnNames: ['place_id'] }),
      new TableIndex({
        name: 'IDX_events_starts_ends_at',
        columnNames: ['starts_at', 'ends_at'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'event_translations',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'event_id', type: 'integer', isNullable: false },
          { name: 'locale', type: 'varchar', length: '8', isNullable: false },
          { name: 'title', type: 'varchar', length: '200', isNullable: false },
          { name: 'summary', type: 'varchar', length: '600', isNullable: true },
          { name: 'description', type: 'text', isNullable: false },
          { name: 'venue_note', type: 'varchar', length: '300', isNullable: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_event_translations_locale',
            expression: "locale IN ('ro', 'en', 'it')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'event_translations',
      new TableForeignKey({
        name: 'FK_event_translations_event_id',
        columnNames: ['event_id'],
        referencedTableName: 'events',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndices('event_translations', [
      new TableIndex({
        name: 'UQ_event_translations_event_locale',
        columnNames: ['event_id', 'locale'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_event_translations_locale',
        columnNames: ['locale'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'condition_snapshots',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'kind', type: 'varchar', length: '32', isNullable: false },
          {
            name: 'severity',
            type: 'varchar',
            length: '24',
            default: "'normal'",
            isNullable: false,
          },
          {
            name: 'source',
            type: 'varchar',
            length: '24',
            default: "'upstream'",
            isNullable: false,
          },
          { name: 'summary_ro', type: 'varchar', length: '500', isNullable: false },
          { name: 'summary_en', type: 'varchar', length: '500', isNullable: true },
          { name: 'summary_it', type: 'varchar', length: '500', isNullable: true },
          { name: 'payload', type: 'jsonb', isNullable: false },
          { name: 'fetched_at', type: 'timestamptz', isNullable: false },
          { name: 'expires_at', type: 'timestamptz', isNullable: false },
          { name: 'is_manual_override', type: 'boolean', default: false, isNullable: false },
          { name: 'override_reason', type: 'varchar', length: '500', isNullable: true },
          { name: 'overridden_by_user_id', type: 'integer', isNullable: true },
          { name: 'last_error', type: 'varchar', length: '500', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_condition_snapshots_kind',
            expression: "kind IN ('weather', 'snow', 'road_prislop')",
          }),
          new TableCheck({
            name: 'CHK_condition_snapshots_severity',
            expression: "severity IN ('normal', 'advisory', 'warning', 'critical')",
          }),
          new TableCheck({
            name: 'CHK_condition_snapshots_source',
            expression: "source IN ('upstream', 'manual_override')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'condition_snapshots',
      new TableForeignKey({
        name: 'FK_condition_snapshots_overridden_by_user_id',
        columnNames: ['overridden_by_user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createIndices('condition_snapshots', [
      new TableIndex({
        name: 'UQ_condition_snapshots_kind',
        columnNames: ['kind'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_condition_snapshots_expires_at',
        columnNames: ['expires_at'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('condition_snapshots', true, true, true);
    await queryRunner.dropTable('event_translations', true, true, true);
    await queryRunner.dropTable('events', true, true, true);
  }
}
