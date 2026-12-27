export const USER_ROLE = {
  VISITOR: 'visitor',
  MEMBER: 'member',
  CONTRIBUTOR: 'contributor',
  BUSINESS_OWNER: 'business_owner',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
} as const;

export const USER_ROLES = [
  USER_ROLE.VISITOR,
  USER_ROLE.MEMBER,
  USER_ROLE.CONTRIBUTOR,
  USER_ROLE.BUSINESS_OWNER,
  USER_ROLE.MODERATOR,
  USER_ROLE.ADMIN,
] as const;

export const ROLE_GROUPS = {
  EDITORIAL: [USER_ROLE.CONTRIBUTOR, USER_ROLE.MODERATOR, USER_ROLE.ADMIN],
  MODERATION: [USER_ROLE.MODERATOR, USER_ROLE.ADMIN],
  ADMIN_ONLY: [USER_ROLE.ADMIN],
} as const;

export const USER_STATUS = {
  ACTIVE: 'active',
  PENDING_VERIFICATION: 'pending_verification',
  SUSPENDED: 'suspended',
} as const;

export const USER_STATUSES = [
  USER_STATUS.ACTIVE,
  USER_STATUS.PENDING_VERIFICATION,
  USER_STATUS.SUSPENDED,
] as const;

export const OAUTH_PROVIDER = {
  GOOGLE: 'google',
  FACEBOOK: 'facebook',
} as const;

export const OAUTH_PROVIDERS = [OAUTH_PROVIDER.GOOGLE, OAUTH_PROVIDER.FACEBOOK] as const;

export const USER_ACTION_TOKEN_PURPOSE = {
  EMAIL_VERIFICATION: 'email_verification',
  PASSWORD_RESET: 'password_reset',
  ADMIN_INVITE: 'admin_invite',
} as const;

export const USER_ACTION_TOKEN_PURPOSES = [
  USER_ACTION_TOKEN_PURPOSE.EMAIL_VERIFICATION,
  USER_ACTION_TOKEN_PURPOSE.PASSWORD_RESET,
  USER_ACTION_TOKEN_PURPOSE.ADMIN_INVITE,
] as const;

export const CONTENT_LOCALE = {
  RO: 'ro',
  EN: 'en',
  IT: 'it',
} as const;

export const CONTENT_LOCALES = [CONTENT_LOCALE.RO, CONTENT_LOCALE.EN, CONTENT_LOCALE.IT] as const;

export const DEFAULT_CONTENT_LOCALE = CONTENT_LOCALE.RO;

export const ARTICLE_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
} as const;

export const ARTICLE_STATUSES = [
  ARTICLE_STATUS.DRAFT,
  ARTICLE_STATUS.PUBLISHED,
  ARTICLE_STATUS.ARCHIVED,
] as const;

export const SLUG_REDIRECT_ENTITY_TYPE = {
  ARTICLE: 'article',
} as const;

export const SLUG_REDIRECT_ENTITY_TYPES = [SLUG_REDIRECT_ENTITY_TYPE.ARTICLE] as const;

export const MEDIA_ASSET_STATUS = {
  PENDING: 'pending',
  READY: 'ready',
  FAILED: 'failed',
} as const;

export const MEDIA_ASSET_STATUSES = [
  MEDIA_ASSET_STATUS.PENDING,
  MEDIA_ASSET_STATUS.READY,
  MEDIA_ASSET_STATUS.FAILED,
] as const;

export const MEDIA_MIME_TYPE = {
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  WEBP: 'image/webp',
  AVIF: 'image/avif',
  PDF: 'application/pdf',
} as const;

export const ALLOWED_MEDIA_MIME_TYPES = [
  MEDIA_MIME_TYPE.JPEG,
  MEDIA_MIME_TYPE.PNG,
  MEDIA_MIME_TYPE.WEBP,
  MEDIA_MIME_TYPE.AVIF,
  MEDIA_MIME_TYPE.PDF,
] as const;

export const MEDIA_STORAGE_PROVIDER = {
  MOCK: 'mock',
  S3: 's3',
} as const;

export const MEDIA_STORAGE_PROVIDERS = [
  MEDIA_STORAGE_PROVIDER.MOCK,
  MEDIA_STORAGE_PROVIDER.S3,
] as const;

export const PLACE_CATEGORY = {
  TRAIL: 'trail',
  ATTRACTION: 'attraction',
  NATURE: 'nature',
  SKI: 'ski',
  TRANSPORT: 'transport',
  LANDMARK: 'landmark',
  SERVICE: 'service',
  OTHER: 'other',
} as const;

export const PLACE_CATEGORIES = [
  PLACE_CATEGORY.TRAIL,
  PLACE_CATEGORY.ATTRACTION,
  PLACE_CATEGORY.NATURE,
  PLACE_CATEGORY.SKI,
  PLACE_CATEGORY.TRANSPORT,
  PLACE_CATEGORY.LANDMARK,
  PLACE_CATEGORY.SERVICE,
  PLACE_CATEGORY.OTHER,
] as const;

export const BUSINESS_TYPE = {
  ACCOMMODATION: 'accommodation',
  RESTAURANT: 'restaurant',
  CAFE: 'cafe',
  PRODUCER: 'producer',
  RENTAL: 'rental',
  TOUR_GUIDE: 'tour_guide',
  SHOP: 'shop',
  WELLNESS: 'wellness',
  SERVICE: 'service',
  OTHER: 'other',
} as const;

export const BUSINESS_TYPES = [
  BUSINESS_TYPE.ACCOMMODATION,
  BUSINESS_TYPE.RESTAURANT,
  BUSINESS_TYPE.CAFE,
  BUSINESS_TYPE.PRODUCER,
  BUSINESS_TYPE.RENTAL,
  BUSINESS_TYPE.TOUR_GUIDE,
  BUSINESS_TYPE.SHOP,
  BUSINESS_TYPE.WELLNESS,
  BUSINESS_TYPE.SERVICE,
  BUSINESS_TYPE.OTHER,
] as const;

export const BUSINESS_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  SUSPENDED: 'suspended',
  ARCHIVED: 'archived',
} as const;

export const BUSINESS_STATUSES = [
  BUSINESS_STATUS.DRAFT,
  BUSINESS_STATUS.PUBLISHED,
  BUSINESS_STATUS.SUSPENDED,
  BUSINESS_STATUS.ARCHIVED,
] as const;

export const BUSINESS_CLAIM_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
} as const;

export const BUSINESS_CLAIM_STATUSES = [
  BUSINESS_CLAIM_STATUS.PENDING,
  BUSINESS_CLAIM_STATUS.APPROVED,
  BUSINESS_CLAIM_STATUS.REJECTED,
  BUSINESS_CLAIM_STATUS.WITHDRAWN,
] as const;

export const EVENT_CATEGORY = {
  FESTIVAL: 'festival',
  CONCERT: 'concert',
  SPORT: 'sport',
  CULTURAL: 'cultural',
  MARKET: 'market',
  COMMUNITY: 'community',
  GUIDED_TOUR: 'guided_tour',
  OTHER: 'other',
} as const;

export const EVENT_CATEGORIES = [
  EVENT_CATEGORY.FESTIVAL,
  EVENT_CATEGORY.CONCERT,
  EVENT_CATEGORY.SPORT,
  EVENT_CATEGORY.CULTURAL,
  EVENT_CATEGORY.MARKET,
  EVENT_CATEGORY.COMMUNITY,
  EVENT_CATEGORY.GUIDED_TOUR,
  EVENT_CATEGORY.OTHER,
] as const;

export const EVENT_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  CANCELLED: 'cancelled',
  ARCHIVED: 'archived',
} as const;

export const EVENT_STATUSES = [
  EVENT_STATUS.DRAFT,
  EVENT_STATUS.PUBLISHED,
  EVENT_STATUS.CANCELLED,
  EVENT_STATUS.ARCHIVED,
] as const;

export const CONDITION_KIND = {
  WEATHER: 'weather',
  SNOW: 'snow',
  ROAD_PRISLOP: 'road_prislop',
} as const;

export const CONDITION_KINDS = [
  CONDITION_KIND.WEATHER,
  CONDITION_KIND.SNOW,
  CONDITION_KIND.ROAD_PRISLOP,
] as const;

export const CONDITION_SEVERITY = {
  NORMAL: 'normal',
  ADVISORY: 'advisory',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const;

export const CONDITION_SEVERITIES = [
  CONDITION_SEVERITY.NORMAL,
  CONDITION_SEVERITY.ADVISORY,
  CONDITION_SEVERITY.WARNING,
  CONDITION_SEVERITY.CRITICAL,
] as const;

export const CONDITION_SOURCE = {
  UPSTREAM: 'upstream',
  MANUAL_OVERRIDE: 'manual_override',
} as const;

export const CONDITION_SOURCES = [
  CONDITION_SOURCE.UPSTREAM,
  CONDITION_SOURCE.MANUAL_OVERRIDE,
] as const;

export const SEARCH_ENTITY_TYPE = {
  ARTICLE: 'article',
  BUSINESS: 'business',
  EVENT: 'event',
} as const;

export const SEARCH_ENTITY_TYPES = [
  SEARCH_ENTITY_TYPE.ARTICLE,
  SEARCH_ENTITY_TYPE.BUSINESS,
  SEARCH_ENTITY_TYPE.EVENT,
] as const;

export const SUBSCRIBER_STATUS = {
  PENDING_CONFIRMATION: 'pending_confirmation',
  CONFIRMED: 'confirmed',
  UNSUBSCRIBED: 'unsubscribed',
} as const;

export const SUBSCRIBER_STATUSES = [
  SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
  SUBSCRIBER_STATUS.CONFIRMED,
  SUBSCRIBER_STATUS.UNSUBSCRIBED,
] as const;

export const NEWSLETTER_TOPIC = {
  WEEKLY_DIGEST: 'weekly_digest',
  EVENTS_WEEKEND: 'events_weekend',
  CONDITIONS_ALERTS: 'conditions_alerts',
  LOCAL_DEALS: 'local_deals',
} as const;

export const NEWSLETTER_TOPICS = [
  NEWSLETTER_TOPIC.WEEKLY_DIGEST,
  NEWSLETTER_TOPIC.EVENTS_WEEKEND,
  NEWSLETTER_TOPIC.CONDITIONS_ALERTS,
  NEWSLETTER_TOPIC.LOCAL_DEALS,
] as const;

export const NEWSLETTER_CONSENT_SOURCE = {
  HOMEPAGE_FOOTER: 'homepage_footer',
  ARTICLE_INLINE: 'article_inline',
  EVENTS_PAGE: 'events_page',
  DIRECTORY_PAGE: 'directory_page',
  API: 'api',
} as const;

export const NEWSLETTER_CONSENT_SOURCES = [
  NEWSLETTER_CONSENT_SOURCE.HOMEPAGE_FOOTER,
  NEWSLETTER_CONSENT_SOURCE.ARTICLE_INLINE,
  NEWSLETTER_CONSENT_SOURCE.EVENTS_PAGE,
  NEWSLETTER_CONSENT_SOURCE.DIRECTORY_PAGE,
  NEWSLETTER_CONSENT_SOURCE.API,
] as const;

export const MAIL_PROVIDER = {
  MOCK: 'mock',
  BREVO: 'brevo',
  SES: 'ses',
  SMTP: 'smtp',
} as const;

export const MAIL_PROVIDERS = [
  MAIL_PROVIDER.MOCK,
  MAIL_PROVIDER.BREVO,
  MAIL_PROVIDER.SES,
  MAIL_PROVIDER.SMTP,
] as const;
