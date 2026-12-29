import type { DataSourceOptions } from 'typeorm';
import { OAuthAccountEntity } from '../../modules/auth/entities/oauth-account.entity.js';
import { UserActionTokenEntity } from '../../modules/auth/entities/user-action-token.entity.js';
import { UserSessionEntity } from '../../modules/auth/entities/user-session.entity.js';
import { UserEntity } from '../../modules/auth/entities/user.entity.js';
import { ArticleTranslationEntity } from '../../modules/content/entities/article-translation.entity.js';
import { ArticleEntity } from '../../modules/content/entities/article.entity.js';
import { CategoryEntity } from '../../modules/content/entities/category.entity.js';
import { SlugRedirectEntity } from '../../modules/content/entities/slug-redirect.entity.js';
import { TagEntity } from '../../modules/content/entities/tag.entity.js';
import { BusinessClaimRequestEntity } from '../../modules/directory/entities/business-claim-request.entity.js';
import { BusinessListingEntity } from '../../modules/directory/entities/business-listing.entity.js';
import { BusinessTranslationEntity } from '../../modules/directory/entities/business-translation.entity.js';
import { PlaceEntity } from '../../modules/directory/entities/place.entity.js';
import { ConditionSnapshotEntity } from '../../modules/conditions/entities/condition-snapshot.entity.js';
import { CommunityPostEntity } from '../../modules/community/entities/community-post.entity.js';
import { EventTranslationEntity } from '../../modules/events/entities/event-translation.entity.js';
import { EventEntity } from '../../modules/events/entities/event.entity.js';
import { MediaAssetEntity } from '../../modules/media/entities/media-asset.entity.js';
import { AbuseReportEntity } from '../../modules/moderation/entities/abuse-report.entity.js';
import { AuditLogEntity } from '../../modules/moderation/entities/audit-log.entity.js';
import { ModerationDecisionEntity } from '../../modules/moderation/entities/moderation-decision.entity.js';
import { NewsletterPreferenceEntity } from '../../modules/newsletter/entities/newsletter-preference.entity.js';
import { SubscriberEntity } from '../../modules/newsletter/entities/subscriber.entity.js';
import { PaymentWebhookEventEntity } from '../../modules/billing/entities/payment-webhook-event.entity.js';
import { PlanEntity } from '../../modules/billing/entities/plan.entity.js';
import { SubscriptionEntity } from '../../modules/billing/entities/subscription.entity.js';
import { BaselineSystemMetadata1700000000000 } from './migrations/1700000000000-baseline-system-metadata.js';
import { CreateAuthTables1700000001000 } from './migrations/1700000001000-create-auth-tables.js';
import { CreateContentAndMediaTables1700000002000 } from './migrations/1700000002000-create-content-and-media-tables.js';
import { CreateDirectoryTables1700000003000 } from './migrations/1700000003000-create-directory-tables.js';
import { CreateEventsAndConditionsTables1700000004000 } from './migrations/1700000004000-create-events-and-conditions-tables.js';
import { CreateSearchIndexesAndNewsletterTables1700000005000 } from './migrations/1700000005000-create-search-indexes-and-newsletter-tables.js';
import { CreateCommunityAndModerationTables1700000006000 } from './migrations/1700000006000-create-community-and-moderation-tables.js';
import { CreateBillingTables1700000007000 } from './migrations/1700000007000-create-billing-tables.js';
import { CreateUserActionTokensTable1700000008000 } from './migrations/1700000008000-create-user-action-tokens-table.js';
import { AddUniqueCategoryAndTagNames1700000009000 } from './migrations/1700000009000-add-unique-category-and-tag-names.js';
import { SystemMetadataEntity } from './seeds/system-metadata.entity.js';

export const DATABASE_ENTITIES = [
  SystemMetadataEntity,
  UserEntity,
  UserSessionEntity,
  OAuthAccountEntity,
  UserActionTokenEntity,
  MediaAssetEntity,
  CategoryEntity,
  TagEntity,
  ArticleEntity,
  ArticleTranslationEntity,
  SlugRedirectEntity,
  PlaceEntity,
  BusinessListingEntity,
  BusinessTranslationEntity,
  BusinessClaimRequestEntity,
  EventEntity,
  EventTranslationEntity,
  ConditionSnapshotEntity,
  SubscriberEntity,
  NewsletterPreferenceEntity,
  CommunityPostEntity,
  ModerationDecisionEntity,
  AbuseReportEntity,
  AuditLogEntity,
  PlanEntity,
  SubscriptionEntity,
  PaymentWebhookEventEntity,
] as const;
export const DATABASE_MIGRATIONS = [
  BaselineSystemMetadata1700000000000,
  CreateAuthTables1700000001000,
  CreateContentAndMediaTables1700000002000,
  CreateDirectoryTables1700000003000,
  CreateEventsAndConditionsTables1700000004000,
  CreateSearchIndexesAndNewsletterTables1700000005000,
  CreateCommunityAndModerationTables1700000006000,
  CreateBillingTables1700000007000,
  CreateUserActionTokensTable1700000008000,
  AddUniqueCategoryAndTagNames1700000009000,
] as const;

export function buildDataSourceOptions(env: {
  readonly databaseUrl: string;
  readonly dbSsl: boolean;
  readonly dbPoolMax: number;
  readonly isDevelopment: boolean;
}): DataSourceOptions {
  return {
    type: 'postgres',
    url: env.databaseUrl,
    ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
    synchronize: false,
    migrationsRun: false,
    logging: env.isDevelopment ? ['error', 'warn'] : ['error'],
    extra: {
      max: env.dbPoolMax,
    },
    entities: [...DATABASE_ENTITIES],
    migrations: [...DATABASE_MIGRATIONS],
  };
}
