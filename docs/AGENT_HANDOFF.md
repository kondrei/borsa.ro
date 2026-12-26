# Borșa.ro — Agent Handoff

Authoritative architecture and lifecycle handoff for coding agents continuing **Phase A** of `apps/api`.

---

## 1. Current State (As of Chapter 7 Complete; Chapter 6 Pending)

| Chapter                           | Status  | Summary                                                                                                                                                                                                                                                                                                                          |
| :-------------------------------- | :------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ch. 1: Foundation & Ops**       | Done    | Zod env validation, TypeORM 1.x (`synchronize: false`), `/api/v1/health`, Helmet OWASP headers, global `ThrottlerGuard`, RFC 9457 filter, `x-request-id`, dev-only Swagger (`/api/docs`), idempotent seed runner                                                                                                                 |
| **Ch. 2: Auth & RBAC**            | Done    | Argon2 email/password auth, JWT access + rotating refresh tokens with reuse detection, session revocation, Google/Facebook OAuth strategy stubs, global default-deny `JwtAuthGuard`, `@Roles()`, `PolicyGuard`                                                                                                                   |
| **Ch. 3: Content & Media**        | Done    | `Article`, `ArticleTranslation` (`ro`/`en`/`it` with `ro` fallback), `Category`, `Tag`, `SlugRedirect` (chained `301` metadata), `MediaAsset` (presigned `PUT` URLs via `MediaStoragePort` + `MediaReadPort`)                                                                                                                    |
| **Ch. 4: Directory & Maps**       | Done    | `Place`, `BusinessListing`, `BusinessTranslation` (`ro`/`en`/`it`), `BusinessClaimRequest`, structured `openingHours` JSONB, `isFeatured`, lat/lng bbox filters, `BusinessOwnershipPolicy`, transactional `member` → `business_owner` promotion (`UserRolePromotionPort`)                                                        |
| **Ch. 5: Events & Live Status**   | Done    | `Event`, `EventTranslation` (`ro`/`en`/`it` with `ro` fallback), DST-safe `Europe/Bucharest` `"this-weekend"` query, `EventOwnershipPolicy`, `PlaceReadPort`, `ConditionSnapshot` (`weather`/`snow`/`road_prislop`), strategy registry, `@nestjs/schedule` refresh, cache TTL + `isStale: true` fallback + admin manual override |
| **Ch. 6: Community & Moderation** | Next    | `CommunityPost`, `ModerationDecision`, `AbuseReport`, `AuditLog` (domain-event-driven)                                                                                                                                                                                                                                           |
| **Ch. 7: Search & Newsletter**    | Done    | Unified Romanian full-text search across published articles, directory, and events (`STORED` generated `tsvector` + `GIN` indexes, diacritic folding, weighted ranking), `Subscriber`, `NewsletterPreference`, double opt-in, GDPR consent tracking, one-click unsubscribe (RFC 8058) via `MailProviderPort`                     |
| **Ch. 8: Billing Readiness**      | Planned | `Plan`, `Subscription`, `PaymentWebhookEvent` (feature-flagged, idempotent webhooks, `PaymentGatewayPort`)                                                                                                                                                                                                                       |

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
│       │   │   └── ports/               # Cross-module interfaces (UserReadPort, UserRolePromotionPort, MediaStoragePort, MediaReadPort, PlaceReadPort, MailProviderPort)
│       │   └── modules/
│       │       ├── auth/                # Ch. 2: controller, service, repositories, entities,
│       │       │                        # mapper, oauth strategies, policies, adapters
│       │       ├── media/               # Ch. 3: presigned uploads, MediaAsset, MediaStoragePort adapter, policy
│       │       ├── content/             # Ch. 3: articles, translations, categories, tags, slug redirects, state machine
│       │       ├── directory/           # Ch. 4: places, business listings, translations, claims, bbox filters, ownership policies, PlaceReadAdapter
│       │       ├── events/              # Ch. 5: events, translations, Europe/Bucharest this-weekend window, state machine, EventOwnershipPolicy
│       │       ├── conditions/          # Ch. 5: ConditionSnapshot, weather/snow/Pasul Prislop strategies, @nestjs/schedule refresh, stale fallback, admin override
│       │       ├── search/              # Ch. 7: unified Romanian FTS across published articles, directory, and events (diacritic folding, weighted ts_rank_cd)
│       │       └── newsletter/          # Ch. 7: Subscriber, NewsletterPreference, double opt-in, GDPR consent, one-click unsubscribe, MailProviderPort + local mock adapter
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

### Admin Creation & Role-Change Roadmap (Not Yet Implemented)

Public registration must **never** accept a `role` field. When implementing admin/role management (either as a Ch. 2.5 addition or inside Ch. 6 alongside `AuditLog`):

1. **First ("Bootstrap") Admin:** Extend `apps/api/src/core/database/seeds/seed.ts` (or add a dedicated CLI script) to read `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` from env/secrets, hash with `PasswordService`, and idempotently insert an `admin` user via TypeORM. Remove the env var after bootstrapping.
2. **Subsequent Admins / Moderators / Contributors:** Add an `@Roles('admin')`-protected endpoint (`PATCH /api/v1/admin/users/:id/role`) that:
   - Validates the target role via `UserRoleSchema`.
   - Updates `users.role` inside a transaction.
   - Revokes the target user's active sessions (or forces refresh) so stale JWT claims do not persist.
   - Emits a `user.role_changed` domain event for Ch. 6 `AuditLog`.
3. **Optional Admin Invite Flow (Post-Ch. 7):** `POST /api/v1/admin/invitations` sends a short-lived signed invite via `MailProviderPort` so invited staff set their own passwords.

---

## 4. Non-Negotiable Engineering Invariants

- **Strict TypeScript:** `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`. Zero `any`, zero `!`, zero `console.log`.
- **Zero raw SQL in app code:** Zero `.query(` calls in `apps/api/src`. All DDL lives in TypeORM migrations.
- **No schema sync:** `synchronize: false` in every environment. Every migration must pass `migration:run -> migration:revert -> migration:run`.
- **No eager relations:** Never use `eager: true`; load relations explicitly with object syntax (`relations: { ... }`).
- **Strict shared schemas:** Define all `@Body`, `@Query`, and `@Param` contracts in `packages/shared` using `z.strictObject(...)` and JSON-Schema-compatible types (`z.iso.datetime()`, never `z.date()` or `z.bigint()`).
- **Primary keys & ID serialization:** All database tables use PostgreSQL `integer GENERATED ALWAYS AS IDENTITY` (`int4`) primary keys starting at `1` (`BaseEntity`). `node-postgres` (`pg`) returns `integer` natively as JavaScript `number`; validate and expose all entity/FK IDs as positive 32-bit integers via `EntityIdSchema` (and `EntityIdParamSchema` for URL route params) in `@borsa/shared`. Retain `uuid` / opaque random values only for non-PK security or external identifiers (e.g., `user_sessions.family_id`, `storage_key`, `providerEventId`, refresh/reset/unsubscribe tokens).
- **Dev-only Swagger:** `/api/docs` and `/api/docs-json` must only mount when `NODE_ENV === 'development'` (404 elsewhere).
- **Scope lock:** Implement one chapter per iteration; verify all exit gates before starting the next chapter.
