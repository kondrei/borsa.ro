import {
  type MigrationInterface,
  type QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateDirectoryTables1700000003000 implements MigrationInterface {
  public readonly name = 'CreateDirectoryTables1700000003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'places',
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
          { name: 'name_ro', type: 'varchar', length: '160', isNullable: false },
          { name: 'name_en', type: 'varchar', length: '160', isNullable: true },
          { name: 'name_it', type: 'varchar', length: '160', isNullable: true },
          { name: 'description_ro', type: 'text', isNullable: true },
          { name: 'description_en', type: 'text', isNullable: true },
          { name: 'description_it', type: 'text', isNullable: true },
          { name: 'address', type: 'varchar', length: '255', isNullable: true },
          { name: 'latitude', type: 'double precision', isNullable: false },
          { name: 'longitude', type: 'double precision', isNullable: false },
          { name: 'elevation_meters', type: 'int', isNullable: true },
          { name: 'cover_media_id', type: 'integer', isNullable: true },
          { name: 'is_published', type: 'boolean', default: true, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_places_category',
            expression:
              "category IN ('trail', 'attraction', 'nature', 'ski', 'transport', 'landmark', 'service', 'other')",
          }),
          new TableCheck({
            name: 'CHK_places_latitude',
            expression: 'latitude >= -90 AND latitude <= 90',
          }),
          new TableCheck({
            name: 'CHK_places_longitude',
            expression: 'longitude >= -180 AND longitude <= 180',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'places',
      new TableForeignKey({
        name: 'FK_places_cover_media_id',
        columnNames: ['cover_media_id'],
        referencedTableName: 'media_assets',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createIndex(
      'places',
      new TableIndex({
        name: 'UQ_places_slug',
        columnNames: ['slug'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'places',
      new TableIndex({ name: 'IDX_places_category', columnNames: ['category'] }),
    );
    await queryRunner.createIndex(
      'places',
      new TableIndex({ name: 'IDX_places_coords', columnNames: ['latitude', 'longitude'] }),
    );
    await queryRunner.createIndex(
      'places',
      new TableIndex({ name: 'IDX_places_is_published', columnNames: ['is_published'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'business_listings',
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
          { name: 'business_type', type: 'varchar', length: '32', isNullable: false },
          { name: 'owner_id', type: 'integer', isNullable: true },
          { name: 'place_id', type: 'integer', isNullable: true },
          { name: 'cover_media_id', type: 'integer', isNullable: true },
          { name: 'phone', type: 'varchar', length: '32', isNullable: true },
          { name: 'email', type: 'varchar', length: '255', isNullable: true },
          { name: 'website_url', type: 'varchar', length: '512', isNullable: true },
          { name: 'address', type: 'varchar', length: '255', isNullable: false },
          { name: 'latitude', type: 'double precision', isNullable: true },
          { name: 'longitude', type: 'double precision', isNullable: true },
          { name: 'opening_hours', type: 'jsonb', isNullable: true },
          { name: 'price_tier', type: 'smallint', isNullable: true },
          { name: 'is_featured', type: 'boolean', default: false, isNullable: false },
          { name: 'is_verified', type: 'boolean', default: false, isNullable: false },
          { name: 'published_at', type: 'timestamptz', isNullable: true },
          { name: 'archived_at', type: 'timestamptz', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_business_listings_status',
            expression: "status IN ('draft', 'published', 'suspended', 'archived')",
          }),
          new TableCheck({
            name: 'CHK_business_listings_type',
            expression:
              "business_type IN ('accommodation', 'restaurant', 'cafe', 'producer', 'rental', 'tour_guide', 'shop', 'wellness', 'service', 'other')",
          }),
          new TableCheck({
            name: 'CHK_business_listings_latitude',
            expression: 'latitude IS NULL OR (latitude >= -90 AND latitude <= 90)',
          }),
          new TableCheck({
            name: 'CHK_business_listings_longitude',
            expression: 'longitude IS NULL OR (longitude >= -180 AND longitude <= 180)',
          }),
          new TableCheck({
            name: 'CHK_business_listings_price_tier',
            expression: 'price_tier IS NULL OR (price_tier >= 1 AND price_tier <= 4)',
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('business_listings', [
      new TableForeignKey({
        name: 'FK_business_listings_owner_id',
        columnNames: ['owner_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_business_listings_place_id',
        columnNames: ['place_id'],
        referencedTableName: 'places',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_business_listings_cover_media_id',
        columnNames: ['cover_media_id'],
        referencedTableName: 'media_assets',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndex(
      'business_listings',
      new TableIndex({
        name: 'UQ_business_listings_slug',
        columnNames: ['slug'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'business_listings',
      new TableIndex({
        name: 'IDX_business_listings_status_type',
        columnNames: ['status', 'business_type'],
      }),
    );
    await queryRunner.createIndex(
      'business_listings',
      new TableIndex({ name: 'IDX_business_listings_owner_id', columnNames: ['owner_id'] }),
    );
    await queryRunner.createIndex(
      'business_listings',
      new TableIndex({ name: 'IDX_business_listings_place_id', columnNames: ['place_id'] }),
    );
    await queryRunner.createIndex(
      'business_listings',
      new TableIndex({ name: 'IDX_business_listings_is_featured', columnNames: ['is_featured'] }),
    );
    await queryRunner.createIndex(
      'business_listings',
      new TableIndex({
        name: 'IDX_business_listings_coords',
        columnNames: ['latitude', 'longitude'],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'business_translations',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'business_listing_id', type: 'integer', isNullable: false },
          { name: 'locale', type: 'varchar', length: '8', isNullable: false },
          { name: 'name', type: 'varchar', length: '200', isNullable: false },
          { name: 'short_description', type: 'varchar', length: '500', isNullable: true },
          { name: 'description', type: 'text', isNullable: false },
          { name: 'seo_title', type: 'varchar', length: '160', isNullable: true },
          { name: 'seo_description', type: 'varchar', length: '320', isNullable: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_business_translations_locale',
            expression: "locale IN ('ro', 'en', 'it')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'business_translations',
      new TableForeignKey({
        name: 'FK_business_translations_listing_id',
        columnNames: ['business_listing_id'],
        referencedTableName: 'business_listings',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'business_translations',
      new TableIndex({
        name: 'UQ_business_translations_listing_locale',
        columnNames: ['business_listing_id', 'locale'],
        isUnique: true,
        where: '"deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'business_translations',
      new TableIndex({ name: 'IDX_business_translations_locale', columnNames: ['locale'] }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'business_claim_requests',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'identity',
            generatedIdentity: 'ALWAYS',
          },
          { name: 'business_listing_id', type: 'integer', isNullable: false },
          { name: 'claimant_user_id', type: 'integer', isNullable: false },
          {
            name: 'status',
            type: 'varchar',
            length: '32',
            default: "'pending'",
            isNullable: false,
          },
          { name: 'evidence_note', type: 'text', isNullable: false },
          { name: 'evidence_media_id', type: 'integer', isNullable: true },
          { name: 'reviewed_by_user_id', type: 'integer', isNullable: true },
          { name: 'reviewed_at', type: 'timestamptz', isNullable: true },
          { name: 'review_note', type: 'varchar', length: '500', isNullable: true },
          { name: 'version', type: 'int', default: 1, isNullable: false },
          { name: 'created_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'updated_at', type: 'timestamptz', default: 'now()', isNullable: false },
          { name: 'deleted_at', type: 'timestamptz', isNullable: true },
        ],
        checks: [
          new TableCheck({
            name: 'CHK_business_claim_requests_status',
            expression: "status IN ('pending', 'approved', 'rejected', 'withdrawn')",
          }),
        ],
      }),
      true,
    );

    await queryRunner.createForeignKeys('business_claim_requests', [
      new TableForeignKey({
        name: 'FK_business_claim_requests_listing_id',
        columnNames: ['business_listing_id'],
        referencedTableName: 'business_listings',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_business_claim_requests_claimant_user_id',
        columnNames: ['claimant_user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_business_claim_requests_evidence_media_id',
        columnNames: ['evidence_media_id'],
        referencedTableName: 'media_assets',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_business_claim_requests_reviewed_by_user_id',
        columnNames: ['reviewed_by_user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);

    await queryRunner.createIndex(
      'business_claim_requests',
      new TableIndex({
        name: 'UQ_business_claim_requests_pending_listing_user',
        columnNames: ['business_listing_id', 'claimant_user_id'],
        isUnique: true,
        where: 'status = \'pending\' AND "deleted_at" IS NULL',
      }),
    );
    await queryRunner.createIndex(
      'business_claim_requests',
      new TableIndex({ name: 'IDX_business_claim_requests_status', columnNames: ['status'] }),
    );
    await queryRunner.createIndex(
      'business_claim_requests',
      new TableIndex({
        name: 'IDX_business_claim_requests_listing_id',
        columnNames: ['business_listing_id'],
      }),
    );
    await queryRunner.createIndex(
      'business_claim_requests',
      new TableIndex({
        name: 'IDX_business_claim_requests_claimant_user_id',
        columnNames: ['claimant_user_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('business_claim_requests', true, true, true);
    await queryRunner.dropTable('business_translations', true, true, true);
    await queryRunner.dropTable('business_listings', true, true, true);
    await queryRunner.dropTable('places', true, true, true);
  }
}
