---
name: borsa-chapter-delivery
description: >-
  Deliver or extend a Borșa.ro backend chapter in apps/api and packages/shared.
  Use when implementing a new chapter (Ch. 3–8), adding a NestJS module, creating
  TypeORM migrations/entities, or extending auth/RBAC user lifecycle features.
---

# Borșa.ro Chapter Delivery

Execute one chapter per iteration against the architecture in [docs/AGENT_HANDOFF.md](../../../docs/AGENT_HANDOFF.md).

## 1. Read Context & Lock Scope

1. Read [docs/AGENT_HANDOFF.md](../../../docs/AGENT_HANDOFF.md) to confirm the active chapter, existing modules, and role/user lifecycle rules.
2. Confirm no work leaks into later chapters.

**Done when:** Active chapter boundaries, required entities, ports, and exit gates are explicitly listed.

## 2. Design Before Coding

Present and wait for approval on:

- Exact file tree (`kebab-case` with role suffixes: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.entity.ts`, `*.mapper.ts`, `*.policy.ts`, `*.dto.ts`, `*.spec.ts`).
- Shared Zod 4.2+ schemas in `packages/shared/src/` (`z.strictObject`, JSON-Schema-safe).
- TypeORM 1.x entities (`BaseEntity` with `integer` `GENERATED ALWAYS AS IDENTITY` PKs starting at `1`, `timestamptz`, `@VersionColumn` where moderated/billed, no `eager: true`) and reversible migration(s).
- Cross-module ports (`apps/api/src/common/ports/`) and authorization policies (`*.policy.ts`).

**Done when:** Design is approved (or user explicitly asks to proceed directly to implementation).

## 3. Implement

1. Add/update schemas and types in `packages/shared/src/` and export them from `packages/shared/src/index.ts`.
2. Build `@borsa/shared` (`npm run build --workspace=packages/shared`).
3. Implement entities and reversible migrations in `apps/api/src/core/database/migrations/`.
4. Implement repositories (TypeORM 1.x APIs only, zero `.query(`), mappers, policies, services (transactions + state machines + domain events), and thin controllers.
5. Wire the module into `apps/api/src/app.module.ts`.
6. Write unit tests (`apps/api/test/unit/`) and e2e tests (`apps/api/test/e2e/`) covering every exit gate of the chapter (including `401`, `403`, `400` unknown fields, and `409` illegal state transitions where applicable).

**Done when:** All chapter requirements and tests are implemented.

## 4. Verify & Audit

Run all checks and fix every failure before reporting completion:

```bash
npm run build
npm run lint --workspace=apps/api
npm run typecheck
npm run migration:run --workspace=apps/api
npm run migration:revert --workspace=apps/api
npm run migration:run --workspace=apps/api
npm run test --workspace=apps/api
```

Static audit on `apps/api/src`:

- `\.query\(` -> **0 matches**
- `\bany\b` -> **0 matches**
- `synchronize:\s*true` -> **0 matches**
- `eager:\s*true` -> **0 matches**

Update the chapter status table in [docs/AGENT_HANDOFF.md](../../../docs/AGENT_HANDOFF.md) once all gates pass.

**Done when:** Every command exits 0, all static audit checks have 0 matches, and `docs/AGENT_HANDOFF.md` reflects the completed chapter.
