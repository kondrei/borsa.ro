# Borșa.ro — Workspace Agent Rules

Monorepo using npm workspaces: `apps/api` (NestJS 12 ESM + TypeORM 1.x + PostgreSQL 16 + Zod 4.2 Standard Schema) and `packages/shared` (`@borsa/shared`).

## Context Pointers

- Read [docs/AGENT_HANDOFF.md](./docs/AGENT_HANDOFF.md) before designing or modifying backend modules, database entities, auth, or user/role lifecycles.
- Use the `borsa-chapter-delivery` skill (`.agents/skills/borsa-chapter-delivery/SKILL.md`) when implementing a backend chapter or adding a new feature module.

## Mandatory Rules

1. **Scope lock:** Work strictly within the active chapter. Propose the file tree, entities, migrations, and ports before generating code for a new chapter.
2. **TypeScript strictness:** Write fully typed ESM TypeScript with `.js` relative imports. Omit `any`, non-null assertions (`!`), and `console.log` (use Pino logger).
3. **TypeORM 1.x discipline:** Keep `synchronize: false` everywhere, use object-shaped `relations` / `select` without `eager: true`, and keep zero `.query(` calls inside `apps/api/src`. Put all schema changes in reversible TypeORM migrations.
4. **Validation & DTOs:** Define every request, query, param, and response contract in `packages/shared` using `z.strictObject(...)` and JSON-Schema-safe types (`z.iso.datetime()`). Pass schemas to `@Body({ schema })`, `@Query({ schema })`, and `@Param({ schema })`. Map entities through `*.mapper.ts`; never return entities from controllers.
5. **Security & RBAC:** Default-deny authentication (`JwtAuthGuard` is global). Mark only intended endpoints `@Public()`. Protect privileged mutations with `@Roles(...)` and resource-level `*.policy.ts` via `@CheckPolicies(...)`. Never allow public registration to accept a `role` field.
6. **Verification:** Before finishing any backend change, run lint, typecheck, migration cycle (`run -> revert -> run` when migrations change), tests, and static checks for `.query(` and `any`.
