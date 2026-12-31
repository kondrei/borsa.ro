# Borșa.ro — Agent Handoff

Authoritative architecture, RBAC, ports, and audit reference for `apps/api`, `@borsa/shared`, and `apps/web` integration.

> **Docs Progress Reminder:** Whenever a prompt instructs you to read instructions from `docs/`, **always update current progress and structure** in the `docs/` files (`docs/FRONTEND_AGENT_PLAN.md`, `docs/AGENT_HANDOFF.md`, `docs/DESIGN_SYSTEM.md.md`, `docs/bor_a_ro_ui_visual_design_system.md`) before completing your work.

---

## 1. System Baseline (Phase A Complete)

Core backend capabilities (Ch. 1–9) are implemented and verified in `apps/api` and `packages/shared`.

| Module / Area                         | Key Entities & Capabilities                                                                                                                                                                                                                                                                                                     |
| :------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Core & Ops (`core/*`, `common/*`)** | Zod env validation, TypeORM 1.x (`synchronize: false`), `/api/v1/health`, Helmet OWASP headers, global `ProxyThrottlerGuard`, RFC 9457 `HttpExceptionFilter`, `x-request-id`, dev-only Swagger (`/api/docs`), OpenAPI/Postman export (`docs/openapi.json`, `docs/borsa-ro.postman_collection.json`), idempotent seed runner     |
| **Auth & Users (`modules/auth`)**     | `User`, `UserSession`, `OAuthAccount`, `UserActionToken`; Argon2 email/password auth, JWT access + rotating refresh tokens with reuse detection, Google/Facebook OAuth stubs, self-service `/users/me`, password change/reset, email verification, admin user listing/role/status/invitations, bootstrap admin seed             |
| **Media (`modules/media`)**           | `MediaAsset`, presigned `PUT` URLs via `MediaStoragePort`, `MediaReadPort`, ownership policy                                                                                                                                                                                                                                    |
| **Content (`modules/content`)**       | `Article`, `ArticleTranslation` (`ro`/`en`/`it`, `ro` fallback), `Category`, `Tag`, `SlugRedirect` (chained `301` metadata), content state machine                                                                                                                                                                              |
| **Directory (`modules/directory`)**   | `Place`, `BusinessListing`, `BusinessTranslation` (`ro`/`en`/`it`), `BusinessClaimRequest`, structured `openingHours` JSONB, `isFeatured`, lat/lng bbox filters, `BusinessOwnershipPolicy`, transactional `member` → `business_owner` promotion (`UserRolePromotionPort`), `PlaceReadAdapter`                                   |
| **Events (`modules/events`)**         | `Event`, `EventTranslation` (`ro`/`en`/`it`, `ro` fallback), DST-safe `Europe/Bucharest` `"this-weekend"` query, `EventOwnershipPolicy`, `PlaceReadPort`                                                                                                                                                                        |
| **Conditions (`modules/conditions`)** | `ConditionSnapshot` (`weather`/`snow`/`road_prislop`), strategy registry, `@nestjs/schedule` refresh, cache TTL + `isStale: true` fallback, admin manual override                                                                                                                                                               |
| **Community (`modules/community`)**   | `CommunityPost` (`small_ad`, `memorial`, `lost_found`), monthly small-ad quota (`Europe/Bucharest`), memorial family-consent validation, strict moderation state machine, PII-redacted public mappers, `CommunityPostOwnershipPolicy`, `CommunityPostModerationAdapter`                                                         |
| **Moderation (`modules/moderation`)** | `ModerationDecision`, `AbuseReport`, `AuditLog` (`AuditLogListener` via `EventEmitter2`), moderation queue & triage                                                                                                                                                                                                             |
| **Search (`modules/search`)**         | Unified Romanian full-text search across published articles, directory, and events (`STORED` generated `tsvector` + `GIN` indexes, diacritic folding, weighted `ts_rank_cd`)                                                                                                                                                    |
| **Newsletter (`modules/newsletter`)** | `Subscriber`, `NewsletterPreference`, double opt-in, GDPR consent tracking, one-click unsubscribe (RFC 8058) via `MailProviderPort`                                                                                                                                                                                             |
| **Billing (`modules/billing`)**       | `Plan`, `Subscription`, `PaymentWebhookEvent`, feature-flagged routes (`BILLING_ENABLED`, `BILLING_WEBHOOKS_ENABLED`), `PaymentGatewayPort` strategy registry (`stripe`, `netopia`, `euplatesc` stubs with timing-safe HMAC), idempotent webhook ledger, `SubscriptionOwnershipPolicy`, RO_CIUS UBL 2.1 e-Factura export mapper |

### Active Focus Areas (Post-Phase A)

1. **Backend features & real provider adapters:** Replace mock/stub adapters (`MediaStoragePort`, `MailProviderPort`, OAuth strategies, `PaymentGatewayPort`) with production implementations behind validated env config, and add new domain modules/endpoints as needed.
2. **Frontend (`apps/web`):** Next.js App Router portal consuming `@borsa/shared` Zod schemas/types and `/api/v1` endpoints defined in `docs/openapi.json`. Chapters 1–6 (`Boilerplate & Foundation`, `Auth, Sessions & Account`, `Home, Conditions & Content`, `Directory, Maps & Events`, `Community, Search & Newsletter`, and `Media & Role Dashboards` including direct-to-S3 `<MediaUploader>`, role-aware `/dashboard/*` shell, Business Owner editor/`openingHours`, Moderator queues, Admin users/conditions/audit panels, and feature-flagged Billing stub) are implemented; **Chapter 7 (`Editorial & Directory Management`)** is next, followed by Chapter 8 (`Hardening, A11y & E2E`) and Chapter 9 (`CI/CD & Final Deploy`) (see `docs/FRONTEND_AGENT_PLAN.md`).
3. **Production hardening & ops:** Deployment configuration, observability, secrets/env management, and CI/CD hardening.

---

## 2. Architecture, Pipeline & Ports

### Request Pipeline Order

`Helmet` → `CORS` → `CorrelationIdMiddleware` → `ProxyThrottlerGuard` → `JwtAuthGuard` (skips `@Public()`) → `RolesGuard` → `PolicyGuard` → `TimeoutInterceptor` → NestJS 12 Standard Schema Validation (`z.strictObject`) → `Controller` → `Service` → `Repository` → `HttpExceptionFilter` (RFC 9457).

### Layering Rules

- **Controllers:** HTTP routing, status codes, decorators only. Map responses through `*.mapper.ts`; never return TypeORM entities.
- **Services:** Business rules, explicit state machines (`409 Conflict` on illegal transitions), transactions (`dataSource.transaction`), domain events.
- **Repositories:** Injectable wrappers around TypeORM 1.x APIs (`findOneBy`, `findBy`, `existsBy`, parameterized `QueryBuilder`). Zero `.query(` calls.
- **Mappers:** Convert entities to typed response DTOs from `@borsa/shared`.
- **Policies:** Resource-level authorization checks wired via `@CheckPolicies(...)` and `PolicyGuard`.

### Cross-Module Ports (`apps/api/src/common/ports/`)

Domain modules depend on narrow port interfaces + symbol tokens rather than injecting sibling services.

| Port                          | Owner / Adapter      | Current Implementation Status                                       |
| :---------------------------- | :------------------- | :------------------------------------------------------------------ |
| `UserReadPort`                | `modules/auth`       | Production DB adapter                                               |
| `UserRolePromotionPort`       | `modules/auth`       | Production DB adapter (transactional role promotion)                |
| `MediaStoragePort`            | `modules/media`      | Local/mock presigned URL stub (ready for S3/R2 adapter)             |
| `MediaReadPort`               | `modules/media`      | Production DB adapter                                               |
| `PlaceReadPort`               | `modules/directory`  | Production DB adapter                                               |
| `CommunityPostModerationPort` | `modules/community`  | Production DB adapter                                               |
| `MailProviderPort`            | `modules/newsletter` | Local mock adapter (ready for Brevo/SES/Resend adapter)             |
| `PaymentGatewayPort`          | `modules/billing`    | `stripe` / `netopia` / `euplatesc` HMAC stubs (ready for live SDKs) |

---

## 3. Users, Auth & RBAC Lifecycle

### Roles (`packages/shared/src/role.schema.ts`)

| Role             | Access Level                                   | How It Is Assigned                                                                                                              |
| :--------------- | :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| `visitor`        | Unauthenticated read-only (`@Public()` routes) | No DB record; default-deny for writes                                                                                           |
| `member`         | Authenticated standard user                    | Default on `POST /api/v1/auth/register` and OAuth first login                                                                   |
| `contributor`    | Trusted content/community contributor          | Promoted via `PATCH /api/v1/admin/users/:id/role`                                                                               |
| `business_owner` | Owns/manages claimed directory listings        | Promoted transactionally on `BusinessClaimRequest` approval                                                                     |
| `moderator`      | Reviews community posts, flags, and claims     | Promoted via `PATCH /api/v1/admin/users/:id/role`                                                                               |
| `admin`          | Full system access + overrides                 | First admin via bootstrap seed (`BOOTSTRAP_ADMIN_EMAIL`/`PASSWORD`); subsequent admins via `PATCH /api/v1/admin/users/:id/role` |

### Account Statuses (`packages/shared/src/auth.schema.ts`)

- `active` — default on signup; can log in and refresh tokens.
- `pending_verification` — email verification pending.
- `suspended` — blocked at login (`403`), refresh (`403` + session family revoked), and OAuth callback (`403`).

### Route Boundaries & Session Rules

1. **Auth & Credentials (`/api/v1/auth/*`):**
   - `POST /register` (`@Public()`, `auth`-throttled, always creates `role: 'member'`, `status: 'active'`), `POST /login`, `POST /refresh` (transactional rotation + reuse detection revoking the entire `familyId`), `POST /logout`, `POST /logout-all`, `GET /sessions`, `DELETE /sessions/:sessionId` (`SessionOwnershipPolicy`).
   - `POST /change-password` (verifies current Argon2 hash, revokes all other sessions), `POST /forgot-password` (`@Public()`, enumeration-safe `200`, hashed single-use `UserActionToken`), `POST /reset-password` (`@Public()`, validates single-use token, revokes all sessions), `POST /verify-email`, `POST /resend-verification`, `POST /accept-invitation`.
   - OAuth (`google` / `facebook`): strategy registry (`status`, `callback`, `link`).
2. **Account Self-Service (`/api/v1/users/me`):**
   - `GET /users/me` and `PATCH /users/me` (strictly safe profile fields like `displayName`; rejects `role`/`status`/`email` via `z.strictObject`). No generic `/users` CRUD.
3. **Admin User Ops (`/api/v1/admin/*`, `@Roles('admin')`):**
   - `GET /admin/users` (paginated, filterable by `role`, `status`, search).
   - `PATCH /admin/users/:id/role` (transactional role update + full session revocation + audit event).
   - `PATCH /admin/users/:id/status` (`active` ↔ `suspended`; blocks self-suspension `409`; revokes all sessions on suspend).
   - `POST /admin/invitations` (short-lived hashed `admin_invite` token via `MailProviderPort`).
4. **Tokens:** `UserActionTokenEntity` (`user_action_tokens`) stores SHA-256 `token_hash` only (`email_verification | password_reset | admin_invite`), never plaintext tokens.

---

## 4. Audit Logging Policy (`audit_logs` vs Pino)

All persistent audit records are emitted via `EventEmitter2` (`DOMAIN_EVENT.AUDIT_LOG_RECORD`) and written by `AuditLogListener` (`modules/moderation/listeners/audit-log.listener.ts`).

### Separation Rule

- **Persist in `audit_logs` (PostgreSQL):** Accountability and security events answering _"who changed permissions, ownership, public visibility, safety data, or security credentials — and when?"_.
- **Keep in Pino structured logs (not `audit_logs`):** High-volume operational telemetry (`GET` requests, routine token refreshes, routine logins, presigned upload generation, minor draft edits).
- **Data hygiene:** Never store secrets, passwords, plaintext tokens, or raw IPs in `metadata` (hash IPs when needed). Propagate `correlationId` via `extractCorrelationId(request)`.

### `DOMAIN_EVENT` Audit Catalog

- **Auth & Users (`modules/auth`):** `auth.refresh.reuse_detected`, `auth.session.revoked`, `auth.sessions.revoked_all`, `auth.oauth.linked`, `user.role_changed`, `user.profile_updated`, `user.password_changed`, `user.password_reset_requested`, `user.password_reset_completed`, `user.email_verified`, `user.status_changed`, `user.invitation_created`
- **Content (`modules/content`):** `article.status.changed`, `article.deleted`
- **Directory & Claims (`modules/directory`):** `business.claim.created`, `business.claim.reviewed`, `business.claim.withdrawn`, `business.moderated`, `business.status.changed`, `business.deleted`
- **Events (`modules/events`):** `event.status.changed`, `event.deleted`
- **Media (`modules/media`):** `media.asset.deleted`
- **Live Conditions (`modules/conditions`):** `condition.override.set`, `condition.override.cleared`
- **Community & Moderation (`modules/community`, `modules/moderation`):** `community.post.created`, `community.post.updated`, `community.post.submitted`, `community.post.archived`, `community.post.deleted`, `community.post.moderated`, `community.post.flagged`, `moderation.abuse_report.created`, `moderation.abuse_report.reviewed`
- **Billing (`modules/billing`):** `billing.plan.created`, `billing.plan.updated`, `billing.subscription.created`, `billing.subscription.status_changed`, `billing.subscription.canceled`, `billing.webhook.processed`

---

## 5. Engineering Invariants & Contract Sync

- **Primary keys & ID serialization:** All tables use PostgreSQL `integer GENERATED ALWAYS AS IDENTITY` (`int4`) primary keys starting at `1` (`BaseEntity`). Validate and expose all entity/FK IDs as positive 32-bit integers via `EntityIdSchema` / `EntityIdParamSchema` in `@borsa/shared`. Reserve `uuid` / opaque random tokens for non-PK security or external IDs (`family_id`, `storage_key`, `providerEventId`, refresh/reset/unsubscribe tokens).
- **Strict shared schemas:** Define all `@Body`, `@Query`, `@Param`, and response DTOs in `packages/shared` using `z.strictObject(...)` and JSON-Schema-safe types (`z.iso.datetime()`, never `z.date()` or `z.bigint()`).
- **OpenAPI & Postman contract sync:** CI enforces that `docs/openapi.json` stays in sync via `npm run openapi:export` + `git diff --exit-code docs/openapi.json`. Run `npm run openapi:export` after any route or schema change.
- **Dev-only Swagger:** `/api/docs` and `/api/docs-json` mount only when `NODE_ENV === 'development'` (`404` elsewhere).
- **TypeORM & static guardrails:** `synchronize: false`, zero `eager: true`, zero `.query(` in `apps/api/src`, zero `any`, zero `!`, zero `console.*` in `apps/api/src` and `packages/shared/src`. All migrations must pass `run -> revert -> run`.
