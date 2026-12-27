import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateBillingTables1700000007000 implements MigrationInterface {
  public readonly name = 'CreateBillingTables1700000007000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'plans',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'code', type: 'varchar', length: '64', isNullable: false },
          { name: 'name', type: 'varchar', length: '120', isNullable: false },
          { name: 'description', type: 'text', isNullable: true },
          { name: 'target', type: 'varchar', length: '32', isNullable: false },
          { name: 'interval', type: 'varchar', length: '16', isNullable: false },
          { name: 'amount_minor', type: 'integer', isNullable: false },
          { name: 'currency', type: 'varchar', length: '3', default: "'RON'", isNullable: false },
          { name: 'vat_rate_bps', type: 'integer', default: 1900, isNullable: false },
          { name: 'is_active', type: 'boolean', default: true, isNullable: false },
          {
            name: 'provider_price_ids',
            type: 'jsonb',
            default: "'{}'::jsonb",
            isNullable: false,
          },
          { name: 'features', type: 'jsonb', default: "'{}'::jsonb", isNullable: false },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_plans_target',
            expression: "target IN ('business_featured', 'small_ad_pack', 'supporter')",
          }),
          new TableCheck({
            name: 'CHK_plans_interval',
            expression: "interval IN ('month', 'year', 'one_time')",
          }),
          new TableCheck({
            name: 'CHK_plans_currency',
            expression: "currency IN ('RON', 'EUR')",
          }),
          new TableCheck({
            name: 'CHK_plans_amount_minor',
            expression: 'amount_minor >= 0',
          }),
          new TableCheck({
            name: 'CHK_plans_vat_rate_bps',
            expression: 'vat_rate_bps >= 0 AND vat_rate_bps <= 10000',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createIndices('plans', [
      new TableIndex({
        name: 'UQ_plans_code_active',
        columnNames: ['code'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_plans_target_active',
        columnNames: ['target', 'is_active'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'subscriptions',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'user_id', type: 'integer', isNullable: false },
          { name: 'plan_id', type: 'integer', isNullable: false },
          { name: 'business_listing_id', type: 'integer', isNullable: true },
          { name: 'provider', type: 'varchar', length: '32', isNullable: false },
          { name: 'provider_customer_id', type: 'varchar', length: '128', isNullable: true },
          { name: 'provider_subscription_id', type: 'varchar', length: '128', isNullable: true },
          { name: 'checkout_url', type: 'varchar', length: '512', isNullable: true },
          {
            name: 'status',
            type: 'varchar',
            length: '32',
            default: "'pending'",
            isNullable: false,
          },
          { name: 'current_period_start', type: 'timestamptz', isNullable: true },
          { name: 'current_period_end', type: 'timestamptz', isNullable: true },
          { name: 'cancel_at_period_end', type: 'boolean', default: false, isNullable: false },
          { name: 'canceled_at', type: 'timestamptz', isNullable: true },
          { name: 'billing_details', type: 'jsonb', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_subscriptions_provider',
            expression: "provider IN ('stripe', 'netopia', 'euplatesc')",
          }),
          new TableCheck({
            name: 'CHK_subscriptions_status',
            expression: "status IN ('pending', 'active', 'past_due', 'canceled', 'expired')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('subscriptions', [
      new TableForeignKey({
        name: 'FK_subscriptions_user_id',
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
      new TableForeignKey({
        name: 'FK_subscriptions_plan_id',
        columnNames: ['plan_id'],
        referencedTableName: 'plans',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
      new TableForeignKey({
        name: 'FK_subscriptions_business_listing_id',
        columnNames: ['business_listing_id'],
        referencedTableName: 'business_listings',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndices('subscriptions', [
      new TableIndex({
        name: 'UQ_subscriptions_provider_external',
        columnNames: ['provider', 'provider_subscription_id'],
        isUnique: true,
        where: '"provider_subscription_id" IS NOT NULL AND "deleted_at" IS NULL',
      }),
      new TableIndex({
        name: 'IDX_subscriptions_user_status',
        columnNames: ['user_id', 'status'],
      }),
      new TableIndex({
        name: 'IDX_subscriptions_status_period_end',
        columnNames: ['status', 'current_period_end'],
      }),
    ]);

    await queryRunner.createTable(
      new Table({
        name: 'payment_webhook_events',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'provider', type: 'varchar', length: '32', isNullable: false },
          { name: 'provider_event_id', type: 'varchar', length: '128', isNullable: false },
          { name: 'event_type', type: 'varchar', length: '80', isNullable: false },
          { name: 'signature_verified', type: 'boolean', default: false, isNullable: false },
          { name: 'payload_hash', type: 'varchar', length: '64', isNullable: false },
          { name: 'payload', type: 'jsonb', isNullable: false },
          {
            name: 'status',
            type: 'varchar',
            length: '32',
            default: "'received'",
            isNullable: false,
          },
          { name: 'subscription_id', type: 'integer', isNullable: true },
          { name: 'processed_at', type: 'timestamptz', isNullable: true },
          { name: 'error_message', type: 'text', isNullable: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_payment_webhook_events_provider',
            expression: "provider IN ('stripe', 'netopia', 'euplatesc')",
          }),
          new TableCheck({
            name: 'CHK_payment_webhook_events_status',
            expression: "status IN ('received', 'processed', 'ignored', 'failed')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'payment_webhook_events',
      new TableForeignKey({
        name: 'FK_payment_webhook_events_subscription_id',
        columnNames: ['subscription_id'],
        referencedTableName: 'subscriptions',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createIndices('payment_webhook_events', [
      new TableIndex({
        name: 'UQ_payment_webhook_events_provider_event_id',
        columnNames: ['provider', 'provider_event_id'],
        isUnique: true,
      }),
      new TableIndex({
        name: 'IDX_payment_webhook_events_status_created',
        columnNames: ['status', 'created_at'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('payment_webhook_events', true, true, true);
    await queryRunner.dropTable('subscriptions', true, true, true);
    await queryRunner.dropTable('plans', true, true, true);
  }
}
