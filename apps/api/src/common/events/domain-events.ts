import type { UserRole } from '@borsa/shared';

export const DOMAIN_EVENT = {
  AUDIT_LOG_RECORD: 'audit.log.record',
  AUTH_REFRESH_REUSE_DETECTED: 'auth.refresh.reuse_detected',
  AUTH_SESSION_REVOKED: 'auth.session.revoked',
  AUTH_SESSIONS_REVOKED_ALL: 'auth.sessions.revoked_all',
  AUTH_OAUTH_LINKED: 'auth.oauth.linked',
  ARTICLE_STATUS_CHANGED: 'article.status.changed',
  ARTICLE_DELETED: 'article.deleted',
  BUSINESS_CLAIM_CREATED: 'business.claim.created',
  BUSINESS_CLAIM_REVIEWED: 'business.claim.reviewed',
  BUSINESS_CLAIM_WITHDRAWN: 'business.claim.withdrawn',
  BUSINESS_MODERATED: 'business.moderated',
  BUSINESS_STATUS_CHANGED: 'business.status.changed',
  BUSINESS_DELETED: 'business.deleted',
  EVENT_STATUS_CHANGED: 'event.status.changed',
  EVENT_DELETED: 'event.deleted',
  MEDIA_ASSET_DELETED: 'media.asset.deleted',
  CONDITION_OVERRIDE_SET: 'condition.override.set',
  CONDITION_OVERRIDE_CLEARED: 'condition.override.cleared',
  COMMUNITY_POST_CREATED: 'community.post.created',
  COMMUNITY_POST_UPDATED: 'community.post.updated',
  COMMUNITY_POST_SUBMITTED: 'community.post.submitted',
  COMMUNITY_POST_ARCHIVED: 'community.post.archived',
  COMMUNITY_POST_DELETED: 'community.post.deleted',
  COMMUNITY_POST_MODERATED: 'community.post.moderated',
  COMMUNITY_POST_FLAGGED: 'community.post.flagged',
  ABUSE_REPORT_CREATED: 'moderation.abuse_report.created',
  ABUSE_REPORT_REVIEWED: 'moderation.abuse_report.reviewed',
  USER_ROLE_CHANGED: 'user.role_changed',
  USER_PROFILE_UPDATED: 'user.profile_updated',
  USER_PASSWORD_CHANGED: 'user.password_changed',
  USER_PASSWORD_RESET_REQUESTED: 'user.password_reset_requested',
  USER_PASSWORD_RESET_COMPLETED: 'user.password_reset_completed',
  USER_EMAIL_VERIFIED: 'user.email_verified',
  USER_STATUS_CHANGED: 'user.status_changed',
  USER_INVITATION_CREATED: 'user.invitation_created',
  BILLING_PLAN_CREATED: 'billing.plan.created',
  BILLING_PLAN_UPDATED: 'billing.plan.updated',
  BILLING_SUBSCRIPTION_CREATED: 'billing.subscription.created',
  BILLING_SUBSCRIPTION_STATUS_CHANGED: 'billing.subscription.status_changed',
  BILLING_SUBSCRIPTION_CANCELED: 'billing.subscription.canceled',
  BILLING_WEBHOOK_PROCESSED: 'billing.webhook.processed',
} as const;

export type DomainEventName = (typeof DOMAIN_EVENT)[keyof typeof DOMAIN_EVENT];

export interface AuditLogEventPayload {
  readonly actorId: number | null;
  readonly actorRole: UserRole | null;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: number | null;
  readonly correlationId?: string | null;
  readonly metadata?: Readonly<Record<string, unknown>>;
  readonly occurredAt?: Date;
}
