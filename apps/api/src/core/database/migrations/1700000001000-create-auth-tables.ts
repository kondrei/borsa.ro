import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateAuthTables1700000001000 implements MigrationInterface {
  public readonly name = 'CreateAuthTables1700000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'users',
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
            name: 'email',
            type: 'varchar',
            length: '320',
            isNullable: false,
          },
          {
            name: 'password_hash',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'display_name',
            type: 'varchar',
            length: '80',
            isNullable: false,
          },
          {
            name: 'role',
            type: 'varchar',
            length: '32',
            default: "'member'",
            isNullable: false,
          },
          {
            name: 'status',
            type: 'varchar',
            length: '32',
            default: "'active'",
            isNullable: false,
          },
          {
            name: 'email_verified_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'last_login_at',
            type: 'timestamptz',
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
            name: 'CHK_users_role',
            expression:
              "role IN ('visitor', 'member', 'contributor', 'business_owner', 'moderator', 'admin')",
          }),
          new TableCheck({
            name: 'CHK_users_status',
            expression: "status IN ('active', 'pending_verification', 'suspended')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'users',
      new TableIndex({
        name: 'UQ_users_email',
        columnNames: ['email'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'users',
      new TableIndex({
        name: 'IDX_users_role',
        columnNames: ['role'],
      }),
    );
    await queryRunner.createIndex(
      'users',
      new TableIndex({
        name: 'IDX_users_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'user_sessions',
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
            name: 'family_id',
            type: 'uuid',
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
            name: 'revoked_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'revoked_reason',
            type: 'varchar',
            length: '64',
            isNullable: true,
          },
          {
            name: 'replaced_by_session_id',
            type: 'integer',
            isNullable: true,
          },
          {
            name: 'ip_address',
            type: 'varchar',
            length: '64',
            isNullable: true,
          },
          {
            name: 'user_agent',
            type: 'varchar',
            length: '512',
            isNullable: true,
          },
          {
            name: 'last_used_at',
            type: 'timestamptz',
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
      }),
      true,
    );

    await queryRunner.createForeignKeys('user_sessions', [
      new TableForeignKey({
        name: 'FK_user_sessions_user_id',
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_user_sessions_replaced_by',
        columnNames: ['replaced_by_session_id'],
        referencedTableName: 'user_sessions',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndex(
      'user_sessions',
      new TableIndex({
        name: 'UQ_user_sessions_token_hash',
        columnNames: ['token_hash'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'user_sessions',
      new TableIndex({
        name: 'IDX_user_sessions_user_id',
        columnNames: ['user_id'],
      }),
    );
    await queryRunner.createIndex(
      'user_sessions',
      new TableIndex({
        name: 'IDX_user_sessions_family_id',
        columnNames: ['family_id'],
      }),
    );
    await queryRunner.createIndex(
      'user_sessions',
      new TableIndex({
        name: 'IDX_user_sessions_active_user',
        columnNames: ['user_id', 'expires_at'],
        where: '"revoked_at" IS NULL AND "deleted_at" IS NULL',
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'oauth_accounts',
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
            name: 'provider',
            type: 'varchar',
            length: '32',
            isNullable: false,
          },
          {
            name: 'provider_user_id',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'provider_email',
            type: 'varchar',
            length: '320',
            isNullable: true,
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
            name: 'CHK_oauth_accounts_provider',
            expression: "provider IN ('google', 'facebook')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'oauth_accounts',
      new TableForeignKey({
        name: 'FK_oauth_accounts_user_id',
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'oauth_accounts',
      new TableIndex({
        name: 'UQ_oauth_accounts_provider_subject',
        columnNames: ['provider', 'provider_user_id'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'oauth_accounts',
      new TableIndex({
        name: 'UQ_oauth_accounts_user_provider',
        columnNames: ['user_id', 'provider'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'oauth_accounts',
      new TableIndex({
        name: 'IDX_oauth_accounts_user_id',
        columnNames: ['user_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('oauth_accounts', true, true, true);
    await queryRunner.dropTable('user_sessions', true, true, true);
    await queryRunner.dropTable('users', true, true, true);
  }
}
