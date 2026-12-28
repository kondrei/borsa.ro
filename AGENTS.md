# Borșa.ro — Workspace Agent Rules

Monorepo using npm workspaces: `apps/api` (NestJS 12 ESM, TypeORM 1.x, PostgreSQL 16, Zod 4.2 Standard Schema), `packages/shared` (`@borsa/shared`), and upcoming `apps/web` (Next.js).

## Context Pointers

- Read [docs/AGENT_HANDOFF.md](./docs/AGENT_HANDOFF.md) before changing backend modules, entities, ports, auth/RBAC, or audit logging, and before integrating `apps/web` with `apps/api`.
- Invoke the `borsa-backend-feature` skill (`.agents/skills/borsa-backend-feature/SKILL.md`) when adding or modifying backend features, modules, endpoints, migrations, or external provider adapters.

## Mandatory Invariants

1. **Shared contracts (`@borsa/shared`):** Define every request, query, param, and response contract in `packages/shared` with `z.strictObject(...)` and JSON-Schema-safe types (`z.iso.datetime()`). Pass schemas to `@Body({ schema })`, `@Query({ schema })`, and `@Param({ schema })`. Rebuild `@borsa/shared` after schema edits and regenerate `docs/openapi.json` (`npm run openapi:export`) whenever API contracts change.
2. **TypeScript & logging:** Write strict ESM TypeScript with `.js` relative imports in `apps/api` and `packages/shared`. Use explicit types (zero `any`, zero non-null `!`) and Pino logger (zero `console.*`).
3. **TypeORM 1.x discipline:** Keep `synchronize: false` everywhere, load relations explicitly with object-shaped `relations`/`select` (zero `eager: true`), and use TypeORM 1.x APIs or parameterized `QueryBuilder` (zero `.query(` in `apps/api/src`). Put all schema changes in reversible migrations.
4. **Security, RBAC & DTOs:** Keep default-deny authentication (`JwtAuthGuard` is global); mark only intended endpoints `@Public()`. Protect privileged mutations with `@Roles(...)` and resource-level `*.policy.ts` via `@CheckPolicies(...)`. Map entities through `*.mapper.ts` and return DTOs only.
5. **Ports & Adapters:** Wire external services (S3, mail, OAuth, payments) behind narrow port interfaces in `apps/api/src/common/ports/`, keeping local/mock adapters functional for dev and tests.
6. **Frontend (`apps/web`):** Consume `@borsa/shared` schemas/types and `/api/v1` endpoints documented in `docs/openapi.json` rather than duplicating DTOs.
7. **Verification:** Before finishing, run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run build`, `npm run test`, static checks for `.query(`, `any`, and `console.*`, `npm run openapi:export` (when API contracts change), and migration `run -> revert -> run` (when migrations change).
