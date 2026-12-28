---
name: borsa-backend-feature
description: >-
  Add or extend backend features, NestJS modules, endpoints, TypeORM migrations,
  or external provider adapters in apps/api and packages/shared. Use when
  implementing new API capabilities, modifying entities or Zod schemas, or wiring
  real S3, mail, OAuth, or payment adapters.
---

# Borșa.ro Backend Feature Delivery

Deliver incremental backend features, bug fixes, and real provider integrations against the architecture in [docs/AGENT_HANDOFF.md](../../../docs/AGENT_HANDOFF.md).

## 1. Read Context & Scope

1. Read [docs/AGENT_HANDOFF.md](../../../docs/AGENT_HANDOFF.md) to align with existing modules, ports, RBAC rules, and audit logging.
2. Identify the exact modules, shared schemas, entities/migrations, ports, policies, and audit events affected by the change.

**Done when:** Affected modules, contracts, persistence changes, ports, and authorization rules are explicitly listed.

## 2. Design Before Coding

For non-trivial changes (new module, new entity/migration, new port, or auth/RBAC change), present and wait for approval on:

- File tree (`kebab-case` with role suffixes: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.entity.ts`, `*.mapper.ts`, `*.policy.ts`, `*.dto.ts`, `*.spec.ts`).
- Shared Zod 4.2+ schemas in `packages/shared/src/` (`z.strictObject`, JSON-Schema-safe).
- TypeORM 1.x entities (`BaseEntity` with `int4` `GENERATED ALWAYS AS IDENTITY` PKs, `timestamptz`, `@VersionColumn` where moderated/billed) and reversible migration(s).
- Ports (`apps/api/src/common/ports/`), authorization policies (`*.policy.ts`), and `DOMAIN_EVENT.AUDIT_LOG_RECORD` events.

Skip waiting for approval when the change is small/localized or the user asked to implement directly.

**Done when:** Design is approved (or explicitly bypassed for direct implementation).

## 3. Implement

1. Add or update schemas and types in `packages/shared/src/`, export them from `packages/shared/src/index.ts`, and run `npm run build --workspace=packages/shared`.
2. Implement entities and reversible migrations in `apps/api/src/core/database/migrations/`.
3. Implement repositories (TypeORM 1.x APIs and parameterized `QueryBuilder` only), mappers, policies, services (transactions, explicit state machines returning `409` on illegal transitions, and audit events), and thin controllers.
4. For external integrations (S3, mail, OAuth, payments), implement an adapter behind the matching port in `apps/api/src/common/ports/`, select it via validated env config in `apps/api/src/core/config/`, and keep mock/local adapters working for tests.
5. Wire new modules or providers into `apps/api/src/app.module.ts`.
6. Write unit tests (`apps/api/test/unit/`) and e2e tests (`apps/api/test/e2e/`) covering happy paths, `401`, `403`, `400` (unknown fields / invalid input), and `409` (illegal state transitions) where applicable.

**Done when:** Implementation and unit/e2e tests cover every new requirement and failure mode.

## 4. Verify, Sync Contracts & Update Docs

Run all applicable checks and resolve every failure before reporting completion:

```bash
npm run build
npm run lint
npm run format:check
npm run typecheck
npm run test
```

Run additionally when relevant:

- **Migrations changed:** `npm run migration:run --workspace=apps/api`, `npm run migration:revert --workspace=apps/api`, `npm run migration:run --workspace=apps/api`.
- **Seeds changed:** run `npm run seed --workspace=apps/api` twice to verify idempotency.
- **Routes or schemas changed:** `npm run openapi:export` (ensures `docs/openapi.json` matches CI) and `npm run postman:sync` when updating the Postman collection.

Static audit (must return **0 matches**):

- `\.query\(` in `apps/api/src`
- `\bany\b` in `apps/api/src` and `packages/shared/src`
- `synchronize:\s*true` in `apps/api/src`
- `eager:\s*true` in `apps/api/src`
- `console\.(log|warn|error|info|debug)` in `apps/api/src` and `packages/shared/src`

Update [docs/AGENT_HANDOFF.md](../../../docs/AGENT_HANDOFF.md) if modules, ports, RBAC/lifecycle rules, or the `DOMAIN_EVENT` audit catalog changed.

**Done when:** Every command exits 0, all static checks have 0 matches, `docs/openapi.json` is in sync, and `docs/AGENT_HANDOFF.md` reflects any architectural changes.
