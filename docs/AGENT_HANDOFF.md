# Borșa.ro — Agent Handoff

Authoritative architecture and lifecycle handoff for coding agents continuing **Phase A** of `apps/api`.

---

## 1. Current State (As of Chapter 8 Complete)

| Chapter                                          | Status  | Summary                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| :----------------------------------------------- | :------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ch. 1: Foundation & Ops**                      | Done    | Zod env validation, TypeORM 1.x (`synchronize: false`), `/api/v1/health`, Helmet OWASP headers, global `ThrottlerGuard`, RFC 9457 filter, `x-request-id`, dev-only Swagger (`/api/docs`), idempotent seed runner                                                                                                                                                                                                                                                     |
| **Ch. 2: Auth & RBAC**                           | Done    | Argon2 email/password auth, JWT access + rotating refresh tokens with reuse detection, session revocation, Google/Facebook OAuth strategy stubs, global default-deny `JwtAuthGuard`, `@Roles()`, `PolicyGuard`                                                                                                                                                                                                                                                       |
| **Ch. 3: Content & Media**                       | Done    | `Article`, `ArticleTranslation` (`ro`/`en`/`it` with `ro` fallback), `Category`, `Tag`, `SlugRedirect` (chained `301` metadata), `MediaAsset` (presigned `PUT` URLs via `MediaStoragePort` + `MediaReadPort`)                                                                                                                                                                                                                                                        |
| **Ch. 4: Directory & Maps**                      | Done    | `Place`, `BusinessListing`, `BusinessTranslation` (`ro`/`en`/`it`), `BusinessClaimRequest`, structured `openingHours` JSONB, `isFeatured`, lat/lng bbox filters, `BusinessOwnershipPolicy`, transactional `member` → `business_owner` promotion (`UserRolePromotionPort`)                                                                                                                                                                                            |
| **Ch. 5: Events & Live Status**                  | Done    | `Event`, `EventTranslation` (`ro`/`en`/`it` with `ro` fallback), DST-safe `Europe/Bucharest` `"this-weekend"` query, `EventOwnershipPolicy`, `PlaceReadPort`, `ConditionSnapshot` (`weather`/`snow`/`road_prislop`), strategy registry, `@nestjs/schedule` refresh, cache TTL + `isStale: true` fallback + admin manual override                                                                                                                                     |
| **Ch. 6: Community & Moderation**                | Done    | `CommunityPost` (`small_ad`, `memorial`, `lost_found`), monthly small-ad quota (`Europe/Bucharest`), memorial family-consent validation, strict moderation state machine, PII-redacted public mappers, `CommunityPostOwnershipPolicy`, `CommunityPostModerationPort`, `ModerationDecision`, `AbuseReport`, domain-event-driven `AuditLog`, and admin `PATCH /api/v1/admin/users/:id/role` with session revocation                                                    |
| **Ch. 7: Search & Newsletter**                   | Done    | Unified Romanian full-text search across published articles, directory, and events (`STORED` generated `tsvector` + `GIN` indexes, diacritic folding, weighted ranking), `Subscriber`, `NewsletterPreference`, double opt-in, GDPR consent tracking, one-click unsubscribe (RFC 8058) via `MailProviderPort`                                                                                                                                                         |
| **Ch. 8: Billing Readiness**                     | Done    | `Plan`, `Subscription`, `PaymentWebhookEvent`, feature-flagged public/webhook routes (`BILLING_ENABLED`, `BILLING_WEBHOOKS_ENABLED`), `PaymentGatewayPort` strategy registry (`stripe`, `netopia`, `euplatesc` stubs with timing-safe HMAC signature verification), idempotent webhook ledger (unique `(provider, provider_event_id)`), `SubscriptionOwnershipPolicy`, subscription state machine, RO_CIUS UBL 2.1 e-Factura export mapper, and billing audit events |
| **Ch. 9: Account Self-Service & Admin User Ops** | Planned | `UserActionToken` (hashed single-use tokens), self-service profile (`/users/me`), password change/reset & email verification (`/auth/*` via `MailProviderPort`), admin user listing/suspension/invitations (`/admin/users/*`), transactional session revocation, and `AuditLog` events                                                                                                                                                                               |

---

## 2. Application Structure

```text
borsa.ro/
├── apps/
│   └── api/
│       ├── src/
│       │   ├── main.ts                  # Entry point
│       │   ├── app.bootstrap.ts         # Helmet, CORS, prefix (/api/v1), Swagger (dev only)
│       │   ├── app.module.ts            # Global guards, filters, interceptors, modules
│       │   ├── core/
│       │   │   ├── config/              # Zod env schema + typed AppConfigService
│       │   │   ├── database/            # DataSource, BaseEntity, migrations/, seeds/
│       │   │   ├── health/              # /api/v1/health (Terminus)
│       │   │   ├── logging/             # nestjs-pino + correlation IDs
│       │   │   ├── openapi/             # Dev-only Swagger UI (/api/docs)
│       │   │   └── security/            # Helmet, CORS, ProxyThrottlerGuard
│       │   ├── common/
│       │   │   ├── decorators/          # @Public, @Roles, @CurrentUser, @CheckPolicies
│       │   │   ├── filters/             # Global RFC 9457 HttpExceptionFilter
│       │   │   ├── guards/              # JwtAuthGuard, RolesGuard, PolicyGuard
│       │   │   ├── interceptors/        # TimeoutInterceptor
│       │   │   ├── middleware/          # CorrelationIdMiddleware
│       │   │   ├── pagination/          # PaginatedResult<T>
│       │   │   ├── policies/            # AuthorizationPolicy, OwnershipPolicy
│       │   │   └── ports/               # Cross-module interfaces (UserReadPort, UserRolePromotionPort, MediaStoragePort, MediaReadPort, PlaceReadPort, MailProviderPort, CommunityPostModerationPort, PaymentGatewayPort)
│       │   └── modules/
│       │       ├── auth/                # Ch. 2: controller, service, repositories, entities,
│       │       │                        # mapper, oauth strategies, policies, adapters
│       │       ├── media/               # Ch. 3: presigned uploads, MediaAsset, MediaStoragePort adapter, policy
│       │       ├── content/             # Ch. 3: articles, translations, categories, tags, slug redirects, state machine
│       │       ├── directory/           # Ch. 4: places, business listings, translations, claims, bbox filters, ownership policies, PlaceReadAdapter
│       │       ├── events/              # Ch. 5: events, translations, Europe/Bucharest this-weekend window, state machine, EventOwnershipPolicy
│       │       ├── conditions/          # Ch. 5: ConditionSnapshot, weather/snow/Pasul Prislop strategies, @nestjs/schedule refresh, stale fallback, admin override
│       │       ├── community/           # Ch. 6: CommunityPost, monthly small-ad quota, memorial consent, state machine, PII-redacted public mapper, ownership policy, CommunityPostModerationAdapter
│       │       ├── moderation/          # Ch. 6: ModerationDecision, AbuseReport, domain-event-driven AuditLogListener, moderation queue & triage
│       │       ├── search/              # Ch. 7: unified Romanian FTS across published articles, directory, and events (diacritic folding, weighted ts_rank_cd)
│       │       ├── newsletter/          # Ch. 7: Subscriber, NewsletterPreference, double opt-in, GDPR consent, one-click unsubscribe, MailProviderPort + local mock adapter
│       │       └── billing/             # Ch. 8: Plan, Subscription, PaymentWebhookEvent, feature-flagged routes, PaymentGatewayPort strategies (Stripe/Netopia/EuPlătesc), idempotent webhooks, e-Factura mapper
│       └── test/
│           ├── unit/
│           └── e2e/                     # Supertest + Testcontainers PostgreSQL
└── packages/
    └── shared/                          # @borsa/shared — Zod 4.2+ schemas & shared types
```

### Request Pipeline Order

`Helmet` -> `CORS` -> `CorrelationIdMiddleware` -> `ProxyThrottlerGuard` -> `JwtAuthGuard` (skips `@Public()`) -> `RolesGuard` -> `PolicyGuard` -> `TimeoutInterceptor` -> NestJS 12 Standard Schema Validation (`z.strictObject`) -> `Controller` -> `Service` -> `Repository` -> `HttpExceptionFilter` (RFC 9457).

### Layering Rules

- **Controllers:** HTTP routing, status codes, decorators only. Never return TypeORM entities directly.
- **Services:** Business rules, state machines, transactions (`dataSource.transaction`).
- **Repositories:** Injectable wrappers around TypeORM 1.x APIs (`findOneBy`, `findBy`, `existsBy`, parameterized `QueryBuilder`). Zero raw SQL (`.query()`).
- **Mappers:** Convert entities to typed response DTOs defined in `@borsa/shared`.
- **Policies:** Resource-level authorization checks wired via `@CheckPolicies(...)` and `PolicyGuard`.
- **Ports & Adapters:** Cross-module reads/integrations depend on narrow interfaces + symbol tokens (e.g., `UserReadPort` instead of injecting `AuthService`).

---

## 3. Users & RBAC Lifecycle

### Roles (`packages/shared/src/role.schema.ts`)

| Role             | Access Level                                   | How It Is Assigned                                                                    |
| :--------------- | :--------------------------------------------- | :------------------------------------------------------------------------------------ |
| `visitor`        | Unauthenticated read-only (`@Public()` routes) | No DB record; default-deny for all writes                                             |
| `member`         | Authenticated standard user                    | Default role on `POST /api/v1/auth/register` and OAuth first login                    |
| `contributor`    | Trusted content/community contributor          | Promoted by an `admin` (future role-management endpoint)                              |
| `business_owner` | Owns/manages claimed directory listings        | Upgraded when `BusinessClaimRequest` is approved in Ch. 4                             |
| `moderator`      | Reviews community posts, flags, and claims     | Promoted by an `admin` (future role-management endpoint)                              |
| `admin`          | Full system access + overrides                 | First admin via bootstrap CLI/seed; subsequent admins promoted by an existing `admin` |

### Account Statuses (`packages/shared/src/auth.schema.ts`)

- `active` — default on signup; can log in and refresh tokens.
- `pending_verification` — reserved for email-verification flows.
- `suspended` — blocked at login (`403`), refresh (`403` + session family revoked), and OAuth callback (`403`).

### Authentication & Session Lifecycle (Implemented in Ch. 2)

1. **Registration (`POST /api/v1/auth/register`):** Public, strict-validated (`email`, `password` min 10 chars, `displayName`), throttled (`auth`). Always creates `role: 'member'`, `status: 'active'`, hashes password with Argon2, creates a `UserSession` with a hashed refresh token and `familyId`, and returns `{ user, tokens }`.
2. **Login (`POST /api/v1/auth/login`):** Verifies Argon2 hash, rejects `suspended` accounts, records `lastLoginAt`, starts a new session family, returns `{ user, tokens }`.
3. **Token Refresh (`POST /api/v1/auth/refresh`):** Rotates the refresh token inside a transaction:
   - Marks old session rotated and links it to the replacement session in the same `familyId`.
   - **Reuse detection:** Presenting an already-revoked/rotated refresh token immediately revokes the entire `familyId` (`reuse_detected`) and throws `401`.
4. **Logout & Session Management:**
   - `POST /api/v1/auth/logout` — revokes the submitted refresh token session owned by the caller.
   - `POST /api/v1/auth/logout-all` — revokes all active sessions for the caller.
   - `GET /api/v1/auth/sessions` — lists active sessions (`isCurrent` flagged).
   - `DELETE /api/v1/auth/sessions/:sessionId` — guarded by `SessionOwnershipPolicy` (owner or `admin`).
5. **OAuth (`google` / `facebook`):** Strategy registry stubs (`status`, `callback`, `link`). Links or creates a `member` account with `passwordHash: null`.

### Chapter 9: Account Self-Service & Admin User Ops (Planned Spec)

Ch. 1–7 anchor account entry to `POST /api/v1/auth/register` (plus OAuth callbacks) and admin role promotion to `PATCH /api/v1/admin/users/:id/role`. Full user self-service and admin user operations are intentionally deferred to **Ch. 9** — **after** Ch. 6 (`AuditLog` / `@nestjs/event-emitter`) and Ch. 7 (`MailProviderPort`) so all security-sensitive user mutations emit consistent audit records and reuse the mail port. Do **not** invent ad-hoc `/auth/*` or generic `/users` CRUD endpoints during earlier chapters.

#### Route Boundaries (No Generic `/users` CRUD)

1. **Account Self-Service (`/api/v1/users/me` or `/api/v1/account/*`):** Keep profile/preference edits separate from `/auth/*` session mechanics.
   - `GET /api/v1/users/me` — authenticated caller profile (mapped via DTO, never raw `UserEntity`).
   - `PATCH /api/v1/users/me` — strictly allows safe self-service fields (`displayName`, future locale/notification preferences). Must **never** accept `role`, `status`, or unverified `email` changes (`z.strictObject`).
2. **Auth & Credential Lifecycle (`/api/v1/auth/*`):** Reserved for sessions, verification, and password credentials.
   - `POST /api/v1/auth/change-password` — authenticated, verifies current Argon2 password, updates `passwordHash`, and revokes all other active `UserSession` records transactionally.
   - `POST /api/v1/auth/forgot-password` — `@Public()`, `auth`-throttled, enumeration-safe (`200` regardless of email existence), creates a hashed single-use `UserActionToken` (`password_reset`) with short TTL and dispatches via `MailProviderPort`.
   - `POST /api/v1/auth/reset-password` — `@Public()`, `auth`-throttled, validates single-use token, updates `passwordHash`, marks token used, and revokes **all** active `UserSession` records transactionally.
   - `POST /api/v1/auth/verify-email` & `POST /api/v1/auth/resend-verification` — verifies/re-issues single-use `email_verification` tokens via `MailProviderPort` and sets `users.emailVerifiedAt`.
3. **Admin User Operations (`/api/v1/admin/users/*`, `@Roles('admin')`):**
   - `GET /api/v1/admin/users` — paginated admin listing filtered by `role`, `status`, and email/name search.
   - `PATCH /api/v1/admin/users/:id/role` — _(already implemented in Ch. 6)_ transactional role update + full session revocation + `user.role_changed` audit event.
   - `PATCH /api/v1/admin/users/:id/status` — transitions `active` ↔ `suspended`; blocks self-suspension (`409`); revokes all active `UserSession` records transactionally when suspending.
   - `POST /api/v1/admin/invitations` _(optional)_ — creates a short-lived hashed `admin_invite` token and sends onboarding email via `MailProviderPort`.
   - **Bootstrap Admin Seed/CLI:** Idempotent bootstrap reading `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` from env/secrets (remove env vars after bootstrap).

#### Data Model, Ports & Audit Requirements

- **Entities:** Add `UserActionTokenEntity` (`user_action_tokens`: `user_id`, `purpose` in `email_verification | password_reset | admin_invite`, `token_hash` SHA-256 unique, `expires_at`, `used_at`, `revoked_at`). Never store plaintext tokens.
- **Narrow Ports (No Service Leakage):** Keep `UserReadPort` and `UserRolePromotionPort` narrow. Other domain modules must never inject `AuthService` / `UsersService` or mutate `users.role` / `users.status` directly.
- **Shared Zod Contracts:** Define all Ch. 9 request/query/response contracts in `packages/shared/src/` using `z.strictObject(...)` before implementation.
- **Domain Events → `AuditLog`:** Emit typed `AuditLogEventPayload` events for `user.profile_updated`, `user.password_changed`, `user.password_reset_requested`, `user.password_reset_completed`, `user.email_verified`, `user.status_changed`, and `user.invitation_created`.
- **Exit Gates:** Self-service cannot escalate `role`/`status` (`400` unknown fields); password reset & suspension immediately invalidate existing refresh tokens (`401`); forgot-password does not leak account existence; single-use tokens reject replay (`400`/`409`); all security events appear in `audit_logs`.

---

## 4. Audit Logging Policy (`audit_logs` vs Pino)

All persistent audit records are emitted via `EventEmitter2` (`DOMAIN_EVENT.AUDIT_LOG_RECORD`) and written by `AuditLogListener` (`modules/moderation/listeners/audit-log.listener.ts`).

### Separation Rule

- **Persist in `audit_logs` (PostgreSQL):** Accountability and security events answering _"who changed permissions, ownership, public visibility, safety data, or security credentials — and when?"_.
- **Keep in Pino structured logs (not `audit_logs`):** High-volume operational telemetry (`GET` requests, routine token refreshes, routine logins, presigned upload generation, minor draft edits) to prevent unbounded table growth.
- **Data hygiene:** Never store secrets, passwords, plaintext tokens, or raw IPs in `metadata` (hash IPs when needed). Propagate `correlationId` via `extractCorrelationId(request)`.

### Implemented `DOMAIN_EVENT` Audit Catalog

- **Auth & Sessions (`modules/auth`):** `auth.refresh.reuse_detected`, `auth.session.revoked`, `auth.sessions.revoked_all`, `auth.oauth.linked`, `user.role_changed`
- **Content (`modules/content`):** `article.status.changed`, `article.deleted`
- **Directory & Claims (`modules/directory`):** `business.claim.created`, `business.claim.reviewed`, `business.claim.withdrawn`, `business.moderated`, `business.status.changed`, `business.deleted`
- **Events (`modules/events`):** `event.status.changed`, `event.deleted`
- **Media (`modules/media`):** `media.asset.deleted`
- **Live Conditions (`modules/conditions`):** `condition.override.set`, `condition.override.cleared`
- **Community & Moderation (`modules/community`, `modules/moderation`):** `community.post.created`, `community.post.updated`, `community.post.submitted`, `community.post.archived`, `community.post.deleted`, `community.post.moderated`, `community.post.flagged`, `moderation.abuse_report.created`, `moderation.abuse_report.reviewed`
- **Billing (`modules/billing`):** `billing.plan.created`, `billing.plan.updated`, `billing.subscription.created`, `billing.subscription.status_changed`, `billing.subscription.canceled`, `billing.webhook.processed`
- **Planned (Ch. 9):** `user.profile_updated`, `user.password_changed`, `user.password_reset_requested`, `user.password_reset_completed`, `user.email_verified`, `user.status_changed`, `user.invitation_created`.

---

## 5. Non-Negotiable Engineering Invariants

- **Strict TypeScript:** `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`. Zero `any`, zero `!`, zero `console.log`.
- **Zero raw SQL in app code:** Zero `.query(` calls in `apps/api/src`. All DDL lives in TypeORM migrations.
- **No schema sync:** `synchronize: false` in every environment. Every migration must pass `migration:run -> migration:revert -> migration:run`.
- **No eager relations:** Never use `eager: true`; load relations explicitly with object syntax (`relations: { ... }`).
- **Strict shared schemas:** Define all `@Body`, `@Query`, and `@Param` contracts in `packages/shared` using `z.strictObject(...)` and JSON-Schema-compatible types (`z.iso.datetime()`, never `z.date()` or `z.bigint()`).
- **Primary keys & ID serialization:** All database tables use PostgreSQL `integer GENERATED ALWAYS AS IDENTITY` (`int4`) primary keys starting at `1` (`BaseEntity`). `node-postgres` (`pg`) returns `integer` natively as JavaScript `number`; validate and expose all entity/FK IDs as positive 32-bit integers via `EntityIdSchema` (and `EntityIdParamSchema` for URL route params) in `@borsa/shared`. Retain `uuid` / opaque random values only for non-PK security or external identifiers (e.g., `user_sessions.family_id`, `storage_key`, `providerEventId`, refresh/reset/unsubscribe tokens).
- **Dev-only Swagger:** `/api/docs` and `/api/docs-json` must only mount when `NODE_ENV === 'development'` (404 elsewhere).
- **Scope lock:** Implement one chapter per iteration; verify all exit gates before starting the next chapter.
