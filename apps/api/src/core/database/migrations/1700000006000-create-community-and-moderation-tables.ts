import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateCommunityAndModerationTables1700000006000 implements MigrationInterface {
  public readonly name = 'CreateCommunityAndModerationTables1700000006000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'community_posts',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'author_id', type: 'integer', isNullable: false },
          { name: 'kind', type: 'varchar', length: '32', isNullable: false },
          { name: 'status', type: 'varchar', length: '32', default: "'draft'", isNullable: false },
          { name: 'title', type: 'varchar', length: '200', isNullable: false },
          { name: 'body', type: 'text', isNullable: false },
          { name: 'price_ron', type: 'integer', isNullable: true },
          { name: 'location_label', type: 'varchar', length: '160', isNullable: true },
          { name: 'media_asset_id', type: 'integer', isNullable: true },
          { name: 'contact_name', type: 'varchar', length: '120', isNullable: true },
          { name: 'contact_phone', type: 'varchar', length: '32', isNullable: true },
          { name: 'contact_email', type: 'varchar', length: '255', isNullable: true },
          { name: 'memorial_consent', type: 'jsonb', isNullable: true },
          { name: 'submitted_at', type: 'timestamptz', isNullable: true },
          { name: 'published_at', type: 'timestamptz', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_community_posts_kind',
            expression: "kind IN ('small_ad', 'memorial', 'lost_found')",
          }),
          new TableCheck({
            name: 'CHK_community_posts_status',
            expression:
              "status IN ('draft', 'pending_review', 'published', 'rejected', 'flagged', 'archived')",
          }),
          new TableCheck({
            name: 'CHK_community_posts_price_ron',
            expression: 'price_ron IS NULL OR price_ron >= 0',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('community_posts', [
      new TableForeignKey({
        name: 'FK_community_posts_author_id',
        columnNames: ['author_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
      new TableForeignKey({
        name: 'FK_community_posts_media_asset_id',
        columnNames: ['media_asset_id'],
        referencedTableName: 'media_assets',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndices('community_posts', [
      new TableIndex({
        name: 'IDX_community_posts_author_kind_created',
        columnNames: ['author_id', 'kind', 'created_at'],
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_community_posts_status_kind_published',
        columnNames: ['status', 'kind', 'published_at'],
      }),
      new TableIndex({
        name: 'IDX_community_posts_status_created',
        columnNames: ['status', 'created_at'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'moderation_decisions',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'target_type', type: 'varchar', length: '32', isNullable: false },
          { name: 'target_id', type: 'integer', isNullable: false },
          { name: 'moderator_id', type: 'integer', isNullable: false },
          { name: 'action', type: 'varchar', length: '32', isNullable: false },
          { name: 'previous_status', type: 'varchar', length: '32', isNullable: false },
          { name: 'next_status', type: 'varchar', length: '32', isNullable: false },
          { name: 'reason', type: 'text', isNullable: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_moderation_decisions_target_type',
            expression: "target_type IN ('community_post')",
          }),
          new TableCheck({
            name: 'CHK_moderation_decisions_action',
            expression: "action IN ('approve', 'reject', 'flag', 'archive', 'restore')",
          }),
          new TableCheck({
            name: 'CHK_moderation_decisions_previous_status',
            expression:
              "previous_status IN ('draft', 'pending_review', 'published', 'rejected', 'flagged', 'archived')",
          }),
          new TableCheck({
            name: 'CHK_moderation_decisions_next_status',
            expression:
              "next_status IN ('draft', 'pending_review', 'published', 'rejected', 'flagged', 'archived')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'moderation_decisions',
      new TableForeignKey({
        name: 'FK_moderation_decisions_moderator_id',
        columnNames: ['moderator_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createIndices('moderation_decisions', [
      new TableIndex({
        name: 'IDX_moderation_decisions_target',
        columnNames: ['target_type', 'target_id', 'created_at'],
      }),
      new TableIndex({
        name: 'IDX_moderation_decisions_moderator',
        columnNames: ['moderator_id', 'created_at'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'abuse_reports',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'target_type', type: 'varchar', length: '32', isNullable: false },
          { name: 'target_id', type: 'integer', isNullable: false },
          { name: 'reporter_id', type: 'integer', isNullable: true },
          { name: 'reporter_ip_hash', type: 'varchar', length: '64', isNullable: true },
          { name: 'reason', type: 'varchar', length: '32', isNullable: false },
          { name: 'details', type: 'text', isNullable: true },
          { name: 'status', type: 'varchar', length: '32', default: "'open'", isNullable: false },
          { name: 'reviewed_by_id', type: 'integer', isNullable: true },
          { name: 'reviewed_at', type: 'timestamptz', isNullable: true },
          { name: 'resolution_note', type: 'text', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_abuse_reports_target_type',
            expression: "target_type IN ('community_post')",
          }),
          new TableCheck({
            name: 'CHK_abuse_reports_reason',
            expression:
              "reason IN ('spam', 'harassment', 'misinformation', 'inappropriate', 'privacy_violation', 'scam', 'other')",
          }),
          new TableCheck({
            name: 'CHK_abuse_reports_status',
            expression: "status IN ('open', 'under_review', 'resolved_action_taken', 'dismissed')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('abuse_reports', [
      new TableForeignKey({
        name: 'FK_abuse_reports_reporter_id',
        columnNames: ['reporter_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_abuse_reports_reviewed_by_id',
        columnNames: ['reviewed_by_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndices('abuse_reports', [
      new TableIndex({
        name: 'IDX_abuse_reports_status_created',
        columnNames: ['status', 'created_at'],
      }),
      new TableIndex({
        name: 'IDX_abuse_reports_target',
        columnNames: ['target_type', 'target_id'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'audit_logs',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'actor_id', type: 'integer', isNullable: true },
          { name: 'actor_role', type: 'varchar', length: '32', isNullable: true },
          { name: 'action', type: 'varchar', length: '80', isNullable: false },
          { name: 'target_type', type: 'varchar', length: '32', isNullable: false },
          { name: 'target_id', type: 'integer', isNullable: true },
          { name: 'correlation_id', type: 'varchar', length: '64', isNullable: true },
          { name: 'metadata', type: 'jsonb', default: "'{}'::jsonb", isNullable: false },
          { name: 'occurred_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'audit_logs',
      new TableForeignKey({
        name: 'FK_audit_logs_actor_id',
        columnNames: ['actor_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createIndices('audit_logs', [
      new TableIndex({
        name: 'IDX_audit_logs_action_occurred',
        columnNames: ['action', 'occurred_at'],
      }),
      new TableIndex({
        name: 'IDX_audit_logs_target',
        columnNames: ['target_type', 'target_id'],
      }),
      new TableIndex({
        name: 'IDX_audit_logs_actor_occurred',
        columnNames: ['actor_id', 'occurred_at'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('audit_logs', true, true, true);
    await queryRunner.dropTable('abuse_reports', true, true, true);
    await queryRunner.dropTable('moderation_decisions', true, true, true);
    await queryRunner.dropTable('community_posts', true, true, true);
  }
}
