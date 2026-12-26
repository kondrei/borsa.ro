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

export const OAUTH_PROVIDERS = [
  OAUTH_PROVIDER.GOOGLE,
  OAUTH_PROVIDER.FACEBOOK,
] as const;

export const CONTENT_LOCALE = {
  RO: 'ro',
  EN: 'en',
  IT: 'it',
} as const;

export const CONTENT_LOCALES = [
  CONTENT_LOCALE.RO,
  CONTENT_LOCALE.EN,
  CONTENT_LOCALE.IT,
] as const;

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

export const SLUG_REDIRECT_ENTITY_TYPES = [
  SLUG_REDIRECT_ENTITY_TYPE.ARTICLE,
] as const;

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
