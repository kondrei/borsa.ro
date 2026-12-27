import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateUserActionTokensTable1700000008000 implements MigrationInterface {
  public readonly name = 'CreateUserActionTokensTable1700000008000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_action_tokens',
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
            name: 'user_id',
            type: 'integer',
            isNullable: false,
          },
          {
            name: 'purpose',
            type: 'varchar',
            length: '32',
            isNullable: false,
          },
          {
            name: 'token_hash',
            type: 'varchar',
            length: '128',
            isNullable: false,
          },
          {
            name: 'expires_at',
            type: 'timestamptz',
            isNullable: false,
          },
          {
            name: 'used_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'revoked_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'version',
            type: 'int',
            default: 1,
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'deleted_at',
            type: 'timestamptz',
            isNullable: true,
          },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_user_action_tokens_purpose',
            expression: "purpose IN ('email_verification', 'password_reset', 'admin_invite')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'user_action_tokens',
      new TableForeignKey({
        name: 'FK_user_action_tokens_user_id',
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'user_action_tokens',
      new TableIndex({
        name: 'UQ_user_action_tokens_token_hash',
        columnNames: ['token_hash'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'user_action_tokens',
      new TableIndex({
        name: 'IDX_user_action_tokens_user_purpose',
        columnNames: ['user_id', 'purpose'],
      }),
    );
    await queryRunner.createIndex(
      'user_action_tokens',
      new TableIndex({
        name: 'IDX_user_action_tokens_active',
        columnNames: ['user_id', 'purpose', 'expires_at'],
        where: '"used_at" IS NULL AND "revoked_at" IS NULL AND "deleted_at" IS NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_action_tokens', true, true, true);
  }
}
