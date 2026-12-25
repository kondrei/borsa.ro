# Borșa.ro

Monorepo for the **Borșa.ro** platform (`apps/api` NestJS 12 backend and `@borsa/shared` Zod contracts).

## Workspace Layout

- `apps/api` — NestJS 12 (ESM), TypeORM 1.x, PostgreSQL 16, Zod 4.2 Standard Schema, Vitest + Testcontainers
- `packages/shared` — Shared Zod schemas, enums, and DTO types (`@borsa/shared`)
- `docs/AGENT_HANDOFF.md` — Architecture, chapter roadmap, and user/RBAC lifecycle guide
- `AGENTS.md` & `.agents/skills/` — Workspace rules and chapter delivery skill for coding agents

## Quick Start

**Prerequisites:** Node.js >= 22.22.3, Docker.

```bash
# 1. Install dependencies & configure env
npm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env

# 2. Start PostgreSQL
docker compose up -d

# 3. Build shared schemas, run migrations & seed
npm run build
npm run migration:run --workspace=apps/api
npm run seed --workspace=apps/api

# 4. Start API in watch mode
npm run start:dev --workspace=apps/api
```

- **Health check:** `GET http://localhost:3000/api/v1/health`
- **Swagger UI (dev only):** `http://localhost:3000/api/docs`

## Common Scripts

| Command                                         | Purpose                                     |
| :---------------------------------------------- | :------------------------------------------ |
| `npm run build`                                 | Build `@borsa/shared` and `apps/api`        |
| `npm run lint`                                  | Run `oxlint` across API and shared packages |
| `npm run typecheck`                             | Run strict TypeScript typechecking          |
| `npm run test`                                  | Run Vitest unit and e2e test suites         |
| `npm run migration:run --workspace=apps/api`    | Apply pending TypeORM migrations            |
| `npm run migration:revert --workspace=apps/api` | Revert the latest migration                 |
| `npm run seed --workspace=apps/api`             | Run idempotent baseline seed                |
