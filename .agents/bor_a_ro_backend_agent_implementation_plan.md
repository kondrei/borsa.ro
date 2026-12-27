# Borșa.ro — Backend Agent Implementation Plan (`apps/api`)

_Last updated: Dec 21, 2026 · Owner: @Andrei_

This document is the authoritative specification for coding agents implementing **Phase A** of the Borșa.ro backend (`apps/api`) inside the monorepo. Implement **one chapter per iteration** and verify every exit gate before moving to the next chapter.

---

## 1. Runtime & Stack Baseline

- **Monorepo layout (npm workspaces):**
  - Root `package.json` with `"workspaces": ["apps/*", "packages/*"]`
  - `apps/api` — NestJS backend
  - `apps/web` — Next.js frontend
  - `packages/shared` (`@borsa/shared`) — shared Zod 4.2+ schemas, enums, and API contracts
- **Runtime & Framework:** Node.js 24 LTS (or 22.22.3+), **NestJS 12 (`12.1.x`, ESM)**, TypeScript `strict` mode.
- **ORM & Database:** **TypeORM 1.1+** with `@nestjs/typeorm` v11+ and **PostgreSQL 16+** (ready for `pgvector` in Phase 3).
- **Validation, Linting & Testing:**
  - **Zod 4.2+** using **NestJS 12 Native Standard Schema** validation (`@Body({ schema })`, `@Query({ schema })`, `@Param({ schema })`)
  - **oxlint** + Prettier
  - **Vitest** + Supertest + Testcontainers (real PostgreSQL for integration/e2e tests)
- **Core Packages:** `@nestjs/config`, `@nestjs/terminus`, `@nestjs/throttler`, `@nestjs/event-emitter`, `@nestjs/schedule`, `@nestjs/cache-manager`, `@nestjs/swagger`, `nestjs-pino`, `helmet`.

---

## 2. Engineering Standards, Security, SOLID & Design Patterns

### 2.1 Code Standards (Mandatory)

- **TypeScript strictness:** Enable `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, and `exactOptionalPropertyTypes: true`. Forbid `any`, non-null assertions (`!`), and `console.log`.
- **Naming & structure:** `kebab-case` files with explicit role suffixes: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.entity.ts`, `*.mapper.ts`, `*.policy.ts`, `*.dto.ts`, `*.spec.ts`.
- **API conventions:** Prefix routes with `/api/v1`, use ISO-8601 UTC timestamps, cursor or validated offset pagination (`page`, `limit`, max `50`), `x-request-id` correlation header, and **RFC 9457 Problem Details** for all error payloads.
- **No entity leakage:** Controllers must never return TypeORM entities directly. Always map entities through dedicated `*.mapper.ts` classes into typed response DTOs.

### 2.2 Validation, OpenAPI 3.0 & Dev-Only Swagger

- **Native Standard Schema (NestJS 12 + Zod 4.2+):**
  - Define all request/query/param schemas in `packages/shared` (`@borsa/shared`) using `z.strictObject(...)` so unknown or injected fields are rejected with `400 Bad Request`.
  - Pass schemas directly to NestJS 12 decorators: `@Body({ schema: CreateArticleSchema })`, `@Query({ schema: PaginationQuerySchema })`, `@Param({ schema: IdParamSchema })`.
  - Every `@Body`, `@Query`, and `@Param` on every endpoint—especially `@Public()` endpoints—must be validated before use. Bound string lengths, page limits (`max: 50`), and enum values strictly.
  - Keep all shared schemas JSON-Schema-compatible (use `z.iso.datetime()` / `z.iso.date()`, never `z.date()` or `z.bigint()`). Validate and serialize PostgreSQL `bigint` entity IDs as positive 64-bit numeric strings (`EntityIdSchema`, matching `pg` driver `int8` string output without IEEE-754 precision loss).
- **OpenAPI & Dev-Only Swagger (`core/openapi`):**
  - Generate OpenAPI 3.0 documentation automatically via `@nestjs/swagger` (reading Standard JSON Schema from Zod 4.2+).
  - Mount Swagger UI (`/api/docs`) and OpenAPI JSON (`/api/docs-json`) **strictly when `NODE_ENV === 'development'`**.
  - In `production`, `staging`, and `test`, do not register Swagger routes at all (must return `404`).

### 2.3 Security, Throttling & OWASP Hardening (`core/security`)

- **Global Throttling (`@nestjs/throttler`):**
  - Register `ThrottlerGuard` globally via `APP_GUARD` with tiered named throttlers:
    - `default`: e.g., 60 requests / 60s per IP
    - `public`: stricter limits for unauthenticated read/search endpoints
    - `auth` / `public-write`: aggressive limits (e.g., 5–10 requests / 60s) on login, register, refresh, newsletter sign-up, and abuse reports
  - Configure proxy trust (`TRUST_PROXY` env var) so real client IPs are resolved behind Caddy/CloudFront.
- **Default-Deny Authentication (Read-Only Visitors):**
  - Register `JwtAuthGuard` globally via `APP_GUARD`.
  - Unauthenticated visitors may only access explicitly marked `@Public()` read-only `GET` endpoints (plus auth login/register and newsletter subscribe).
  - All mutating routes (`POST`, `PUT`, `PATCH`, `DELETE`) require authentication, role checks (`@Roles`), and resource ownership policies (`PolicyGuard`) unless explicitly documented as a rate-limited public submission.
- **OWASP HTTP Security Headers (`helmet`):**
  - Register `helmet` in `main.ts` and disable `X-Powered-By` (`app.disable('x-powered-by')`).
  - Enforce:
    - `Content-Security-Policy`: `default-src 'none'; frame-ancestors 'none'` (relaxed only on `/api/docs` when `NODE_ENV === 'development'`)
    - `Strict-Transport-Security` (HSTS): enabled outside local dev (`max-age=31536000; includeSubDomains`)
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: DENY`
    - `Referrer-Policy: no-referrer`
    - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
    - `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-site`
    - `Cache-Control: no-store` on authenticated/sensitive responses
- **CORS & Body Limits:**
  - Explicit CORS origin allowlist from `CORS_ORIGINS` env var (never `*` with credentials).
  - Strict JSON payload size limit (`100kb`) to prevent payload DoS.

### 2.4 SOLID Applied to NestJS

- **S — Single Responsibility:** Controllers handle HTTP routing/status codes only. Services enforce business rules and transactions. Repositories handle TypeORM persistence. Mappers handle DTO transformations. Policies handle authorization checks.
- **O — Open/Closed:** Add new OAuth providers, live-condition sources (weather/snow/road), or payment gateways (Stripe, Netopia, EuPlătesc) by registering new strategy classes without editing existing orchestrators.
- **L — Liskov Substitution:** Every adapter implementing `MediaStoragePort`, `MailProviderPort`, or `PaymentGatewayPort` honors identical contracts so local mocks, S3, Brevo, or SES can be swapped transparently.
- **I — Interface Segregation:** Split cross-module contracts into narrow read/write ports (e.g., `UserReadPort` instead of injecting `AuthService`).
- **D — Dependency Inversion:** Domain services depend on TypeScript interfaces + injection tokens (`Symbol('MEDIA_STORAGE_PORT')`), never directly on AWS SDK, nodemailer, or Stripe SDK classes.

### 2.5 Required Design Patterns

- **Repository + Mapper Pattern:** Wrap TypeORM repositories in custom injectable `*.repository.ts` classes.
- **Strategy Pattern:** Used for OAuth providers, live-condition fetchers, and payment processors.
- **Explicit State Machine:** Enforced in domain services for content (`draft → published → archived`) and community/memorial moderation (`draft → pending_review → published | rejected | flagged → archived`). Illegal transitions throw `409 Conflict`.
- **Policy / Guard Pattern:** Combine `@Roles(...)` with resource-level `*.policy.ts` checks via `PolicyGuard`.
- **Unit of Work (Transactions):** Wrap multi-table writes in `dataSource.transaction(async (manager) => ...)` and use TypeORM 1.x `await using` for manual `QueryRunner` control.
- **Internal Domain Events & Audit Policy:** Emit typed `DOMAIN_EVENT.AUDIT_LOG_RECORD` payloads via `@nestjs/event-emitter` (handled by `AuditLogListener`) for accountability and security-sensitive mutations — permissions/roles, auth security signals (`auth.refresh.reuse_detected`, session revocations, OAuth linking, and Ch. 9 password/verification/status ops), ownership/claims (`business.claim.*`, `business.moderated`), public visibility transitions and deletions (`article.*`, `business.*`, `event.*`, `media.asset.deleted`, `community.post.*`), moderation/abuse triage, and live-condition safety overrides (`condition.override.*`). Keep high-volume telemetry (routine logins, token refreshes, `GET` requests, minor draft saves, presigned upload requests) in Pino structured logs rather than `audit_logs`, and never store secrets, plaintext tokens, or raw IPs in `metadata`.

---

## 3. Strict TypeORM 1.x Rules (Zero Raw SQL)

1. **Zero raw SQL in application code:** Never call `dataSource.query()`, `entityManager.query()`, or `queryRunner.query()` inside repositories, services, or controllers.
2. **Use TypeORM 1.x canonical APIs:**
   - Object-shaped `select` and `relations` (`relations: { category: true }`, never string arrays).
   - `findOneBy`, `findBy`, and `existsBy` (never deprecated v0.3 methods).
   - `returning` on `update()` and `upsert()` to avoid redundant `SELECT` queries.
   - Parameterized `QueryBuilder` (`.where('entity.slug = :slug', { slug })`) for filtering, pagination, sorting, and search — never string interpolation.
3. **Schema & relation discipline:**
   - `synchronize: false` in **all** environments; every schema change requires a versioned TypeORM migration (`migration:run` and `migration:revert` must both pass).
   - Forbid `eager: true` on all relations; load relations explicitly to avoid N+1 queries.
   - Use PostgreSQL `bigint` identity primary keys (`GENERATED ALWAYS AS IDENTITY`, starting at `1`) for all table `id` columns and matching `bigint` foreign keys (keeping `uuid` / opaque random strings for non-PK security or external identifiers such as `family_id`, `providerEventId`, and refresh/reset/unsubscribe tokens), `timestamptz` timestamps, `@DeleteDateColumn` for soft deletes, `@VersionColumn` on moderated/billing entities, and TypeORM 1.x partial indexes where appropriate.
4. **Full-text search & extensions:** Isolate PostgreSQL DDL (e.g., `GIN` / `tsvector` indexes) exclusively inside migration files; query them via parameterized `QueryBuilder` expressions in repositories.

---

## 4. NestJS Architecture & Request Pipeline

```text
apps/api/src/
├── main.ts
├── app.module.ts
├── core/
│   ├── config/          # Zod env schema + typed ConfigService wrapper
│   ├── database/        # DataSource, BaseEntity, migrations/, seeds/
│   ├── openapi/         # Dev-only Swagger/OpenAPI 3.0 setup
│   ├── security/        # Helmet OWASP config, CORS, Throttler setup
│   ├── logging/         # nestjs-pino + correlation ID propagation
│   └── health/          # @nestjs/terminus DB + memory checks
├── common/
│   ├── decorators/      # @CurrentUser(), @Roles(), @Public(), @Idempotent()
│   ├── filters/         # Global RFC 9457 HttpExceptionFilter + TypeORM error mapper
│   ├── guards/          # JwtAuthGuard, RolesGuard, PolicyGuard, ThrottlerGuard
│   ├── interceptors/    # CorrelationId, RequestLogging, Timeout
│   ├── pagination/      # Shared pagination DTO + PaginatedResult<T>
│   └── ports/           # MediaStoragePort, MailProviderPort, PaymentGatewayPort
└── modules/
    ├── auth/
    ├── content/
    ├── media/
    ├── directory/
    ├── events/
    ├── conditions/
    ├── community/
    ├── moderation/
    ├── search/
    ├── newsletter/
    └── billing/
```

**Global pipeline order:**
`Helmet` → `CORS` → `CorrelationIdMiddleware` → `ThrottlerGuard` → `JwtAuthGuard` (skips `@Public()`) → `RolesGuard` / `PolicyGuard` → `TimeoutInterceptor` → Native Standard Schema Validation (Zod `strictObject`) → `Controller` → `Service` → `Repository` → `GlobalExceptionFilter` (RFC 9457).

---

## 5. Chapter-by-Chapter Agent Execution Plan (Phase A)

| Chapter                           | Modules                                                                                                    | Entities / Tables                                                                                       | Core Capabilities & Patterns                                                                                                                                                                                                                                                              | Exit Gate (Must Pass Before Next Chapter)                                                                                                                                                                                                                        |
| :-------------------------------- | :--------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ch. 1: Foundation & Ops**       | `core/config`, `core/database`, `core/openapi`, `core/security`, `core/health`, `core/logging`, `common/*` | `BaseEntity` (abstract: `id`, `createdAt`, `updatedAt`, `deletedAt`)                                    | Zod fail-fast env validation, TypeORM 1.x `DataSource` (`synchronize: false`), `/api/v1/health` via Terminus, Helmet OWASP headers, global `ThrottlerGuard`, strict Zod validation, RFC 9457 filter, `x-request-id`, dev-only Swagger (`/api/docs`), idempotent seed runner               | App boots cleanly; missing env exits non-zero; `migration:run → revert → run` passes; `/health` returns `200` with OWASP headers; burst requests return `429`; unknown fields return `400`; `/api/docs` returns `200` in `development` and `404` in `production` |
| **Ch. 2: Auth & RBAC**            | `modules/auth`                                                                                             | `User`, `UserSession` (hashed refresh tokens), `OAuthAccount`                                           | Email/password (Argon2), JWT access + rotating refresh tokens, logout/revocation, Strategy interfaces for Google/Facebook OAuth, global default-deny `JwtAuthGuard`, roles (`visitor`, `member`, `contributor`, `business_owner`, `moderator`, `admin`), `@CurrentUser()` & `PolicyGuard` | Auth unit + e2e tests pass (register, login, refresh rotation, reuse detection, unauthenticated write returns `401`, unauthorized role returns `403`, auth endpoint throttle triggers `429`)                                                                     |
| **Ch. 3: Content & Media**        | `modules/content`, `modules/media`                                                                         | `Article`, `ArticleTranslation` (`ro`/`en`), `Category`, `Tag`, `SlugRedirect`, `MediaAsset`            | Locale fallback (`ro` default, `en` secondary), immutable slug redirect tracking, content state machine (`draft → published → archived`), S3 presigned upload URLs via `MediaStoragePort` (no binary proxying through NestJS)                                                             | CRUD + publish transitions + slug redirect `301` metadata + presigned URL mock tests pass                                                                                                                                                                        |
| **Ch. 4: Directory & Maps**       | `modules/directory`                                                                                        | `BusinessListing`, `BusinessTranslation`, `Place`, `BusinessClaimRequest`                               | Accommodation/restaurants/producers/trails directory, structured opening hours JSONB, lat/lng bounding-box & category filters via `QueryBuilder`, owner claim workflow + `BusinessOwnershipPolicy`, `isFeatured` flag                                                                     | Filtering, bounding-box query, and owner-only update policy tests pass                                                                                                                                                                                           |
| **Ch. 5: Events & Live Status**   | `modules/events`, `modules/conditions`                                                                     | `Event`, `EventTranslation`, `ConditionSnapshot`                                                        | Events calendar + `"this-weekend"` query (Europe/Bucharest timezone), Strategy-based fetchers for weather/snow/Pasul Prislop road status, `@nestjs/schedule` refresh, cache TTL + stale-fallback flag + admin manual override                                                             | Timezone weekend query passes; simulated upstream outage returns cached snapshot with `isStale: true`                                                                                                                                                            |
| **Ch. 6: Community & Moderation** | `modules/community`, `modules/moderation`                                                                  | `CommunityPost` (`small_ad`, `memorial`, `lost_found`), `ModerationDecision`, `AbuseReport`, `AuditLog` | Monthly quota check (1–2 free small ads/month per user), memorial family-consent metadata requirement, strict moderation state machine, PII redaction in public list mappers, domain-event-driven `AuditLog`                                                                              | Quota enforcement, illegal state transition `409`, memorial consent validation, and audit log e2e tests pass                                                                                                                                                     |
| **Ch. 7: Search & Newsletter**    | `modules/search`, `modules/newsletter`                                                                     | `Subscriber`, `NewsletterPreference`                                                                    | Unified search across published articles, directory, and events using parameterized `QueryBuilder` + Postgres Romanian full-text indexing; double opt-in token flow, GDPR consent timestamp/source, one-click unsubscribe via `MailProviderPort`                                          | Romanian diacritics search relevance tests pass; double opt-in + unsubscribe flow verified                                                                                                                                                                       |
| **Ch. 8: Billing Readiness**      | `modules/billing`                                                                                          | `Plan`, `Subscription`, `PaymentWebhookEvent`                                                           | Monetization plumbing (disabled behind feature flags), `PaymentGatewayPort` strategy (Stripe/Netopia/EuPlătesc stubs), signature verification, idempotent webhook ledger (unique `providerEventId`), e-Factura export payload mapper                                                      | Duplicate webhook replay is idempotent (`200` no-op); invalid signature returns `400/401`; feature flags gate public routes                                                                                                                                      |

---

## 6. Agent Execution & Verification Workflow (npm workspaces)

Follow this workflow for every chapter:

1. **Scope lock:** Implement only Chapter N. Do not scaffold or implement features from later chapters.
2. **Design first:** Output the exact file tree, TypeORM entities, migrations, and ports before generating code, and wait for approval.
3. **Implement & verify:** Run and report passing output for:
   - `npm run lint --workspace=apps/api`
   - `npm run typecheck --workspace=apps/api`
   - `npm run migration:run --workspace=apps/api && npm run migration:revert --workspace=apps/api && npm run migration:run --workspace=apps/api`
   - `npm run test --workspace=apps/api`
4. **Pre-commit static audit:**
   - Grep `apps/api/src` for `.query(` → **0 matches**
   - Grep `apps/api/src` for `\bany\b` → **0 matches**
   - Confirm `synchronize: false` in all TypeORM configs.
