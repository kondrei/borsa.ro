# Borșa.ro — Frontend Agent Implementation Plan (`apps/web`)

Authoritative specification for implementing the **Borșa.ro** frontend (`apps/web`) against the completed Phase A backend (`apps/api`) and shared contract package (`packages/shared` / `@borsa/shared`).

Execute **one chapter per iteration**. Do not implement features from later chapters or modify `apps/api` unless a contract gap is explicitly approved.

> **Docs Progress Reminder:** Whenever a prompt instructs you to read instructions from `docs/`, **always update the current progress, chapter status (`Implemented` / `Next`), and directory structure** across the `docs/` files (`docs/FRONTEND_AGENT_PLAN.md`, `docs/AGENT_HANDOFF.md`, `docs/DESIGN_SYSTEM.md.md`, `docs/bor_a_ro_ui_visual_design_system.md`) before finishing.

---

## 1. Stack, Context & Monorepo Baseline

- **Authoritative References:**
  - Backend contracts & RBAC: `docs/AGENT_HANDOFF.md` and `docs/openapi.json`
  - Visual design system: `docs/DESIGN_SYSTEM.md` and `docs/design-reference.jpg`
- **Monorepo:** Existing `npm` workspaces monorepo (`--workspace=apps/web`, `--workspace=packages/shared`).
- **Framework:** Next.js (App Router, React 19, TypeScript strict mode).
- **Styling & UI:** Tailwind CSS + accessible Radix UI / shadcn/ui primitives.
- **Contracts & Validation:** Consume `@borsa/shared` Zod 4.2+ schemas (`z.strictObject`, `EntityIdSchema`, ISO datetime strings) and inferred types directly. **Never duplicate backend DTOs in `apps/web`.**
- **Tooling & Testing:** `oxlint` + Prettier (wired into root Husky / `lint-staged`), `tsc --noEmit`, Vitest + React Testing Library (unit/component), and Playwright (E2E).

---

## 2. Visual Direction — "Dark-Mode Mountain Cinema"

All UI work across Chapters 1–9 MUST strictly follow **`docs/DESIGN_SYSTEM.md`** and match the aesthetic of **`docs/design-reference.jpg`** across mobile (`390px`), tablet (`768px`), and desktop (`1280px+`):

- **Color & Surface System:** Deep Alpine Midnight canvas (`#090E16`), Elevated Slate (`#111827`), frosted glass panels (`rgba(15, 23, 42, 0.58)` + `backdrop-blur-md` + `1px` `white/12` border), Snow White display titles (`#F8FAFC`), and semantic status accents (Emerald open, Amber caution/`isStale`, Crimson closed/error, Alpine Sky accent).
- **Photography & Text Blending (Mandatory on Every Screen):** Full-bleed hero banners (`PhotoHero` on Home, `PageHero` on all inner pages) and photo-forward cards with smooth dark gradient scrims (`alpine-scrim-top`, `alpine-scrim-bottom`, `alpine-scrim-left`, `alpine-scrim-backdrop`) so imagery extends behind the translucent sticky header (`-mt-16`) and dissolves seamlessly into `--bg-canvas` (`#090E16`) while maintaining WCAG 2.1 AA contrast.
  - **Every screen in every chapter MUST include a blended hero image:** Use `PageHero` (`apps/web/src/components/layout/page-hero.tsx`) with `variant="backdrop"` + frosted dark cards (`bg-[var(--bg-surface)]/85 backdrop-blur-xl`) for focused workflows (auth, account, dashboards, newsletter confirm/unsubscribe, unauthorized, error pages), and `variant="banner"` for editorial, directory, events, community, and search pages. Choose thematic alpine imagery from `PAGE_HERO_IMAGES` (or the entity's own uploaded `MediaAsset` cover photo when available, falling back to `PAGE_HERO_IMAGES`).
- **Typography:** `Plus Jakarta Sans` (display) + `Inter` (UI/body) loaded via `next/font/google` with `latin-ext` subset for Romanian diacritics (`ă, â, î, ș, ț`), fluid display titles, and `tabular-nums` for temperatures, snow depth, prices, and hours.
- **Responsive Navigation:** Sticky translucent top navbar on desktop, compact drawer + inline search on tablet, and minimal top header + fixed frosted bottom tab bar on mobile (`md:hidden`).
- **Memorials:** Respectful muted slate surface (`--memorial-surface`) visually distinct from commercial small ads.

---

## 3. Mandatory Engineering Invariants

1. **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `exactOptionalPropertyTypes: true`. **Zero `any`, zero `!` non-null assertions, zero `console.*`.**
2. **Typed API Layer & RFC 9457 Errors:** Centralize all HTTP calls in `apps/web/src/lib/api/`. Parse RFC 9457 Problem Details (`type`, `title`, `status`, `detail`, `instance`) into typed UI errors, propagate `x-request-id`, and handle `429` throttling gracefully.
3. **Auth & Session Safety:** Use Next.js Route Handlers (BFF proxy) to store JWT access and rotating refresh tokens in **HttpOnly, Secure, SameSite=Lax cookies**. Never store tokens in `localStorage` or `sessionStorage`. On refresh-reuse `401`, clear cookies and redirect cleanly to login.
4. **i18n & Locale Fallback:** Support `ro` (default), `en`, and `it` routes/UI dictionaries (`/[locale]/...`), matching the backend's `ro`-fallback translation model.
5. **Direct-to-S3 Media:** Upload files directly to the presigned PUT URL returned by `apps/api` (`modules/media`)—never proxy binary uploads through Next.js Route Handlers.
6. **Feature Flags:** Gate all billing/monetization UI behind `NEXT_PUBLIC_BILLING_ENABLED` (default `false`) to match backend `BILLING_ENABLED`.
7. **Server vs. Client Discipline:** Default to React Server Components (RSC) for data fetching, SEO metadata, and initial page renders; isolate `'use client'` to interactive leaves (forms, filters, maps, modals, uploaders).

---

## 4. Target Directory Structure (`apps/web/src`)

```text
apps/web/src/
├── app/
│   ├── globals.css              # Design tokens from docs/DESIGN_SYSTEM.md + adaptive hero scrims + Leaflet dark overrides
│   ├── robots.ts                # Dynamic robots.txt rules + sitemap pointer
│   ├── sitemap.ts               # Localized sitemap (static routes + published articles, categories, tags, businesses, events)
│   ├── [locale]/
│   │   ├── layout.tsx           # Root localized layout, fonts, theme, Header, Footer, MobileTabBar
│   │   ├── page.tsx             # Home (AtmosphericHero, Live ConditionsStrip, Featured Guides, Portal Grid, This Weekend strip)
│   │   ├── conditii/            # Live Conditions breakdown (weather, snow/slopes, Pasul Prislop DN18)
│   │   ├── ghid/                # Articles/Guides index, [slug] detail (SlugRedirect 301), categorii/[slug], etichete/[slug]
│   │   ├── firme/               # (Ch. 4) Business Directory index (filters + split Leaflet map) & [slug] detail (openingHours, mini-map, claims)
│   │   ├── evenimente/          # (Ch. 4) Events calendar ("Acest weekend" Europe/Bucharest + "Toate viitoare") & [slug] detail (.ics export)
│   │   ├── auth/                # login, register, forgot-password, reset-password, verify-email, oauth, accept-invitation
│   │   ├── account/             # /users/me profile, security, sessions & /account/postari ("Postările mele")
│   │   ├── comunitate/          # (Ch. 5) Public Community board, [id] detail (PII-redacted, memorial dignity), /nou composer
│   │   ├── cautare/             # (Ch. 5) Unified Romanian FTS results
│   │   ├── newsletter/          # (Ch. 5) Double opt-in confirm, preferences, RFC 8058 unsubscribe
│   │   └── dashboard/           # (Ch. 6 & Ch. 7) Role-gated Owner (/owner, /owner/[id]), Moderation (/moderation, /reports, /claims), Editorial & Directory Management (/manage/businesses, /places, /articles, /events), Admin (/admin/users, /conditions, /audit), and gated Billing (/billing)
│   └── api/
│       ├── auth/                # BFF Route Handlers (login, register, refresh, logout, me, sessions, oauth)
│       ├── directory/claims/    # BFF Route Handlers (POST claims, GET claims/mine, PATCH claims/[id]/withdraw)
│       ├── community/           # BFF Route Handlers (POST/PATCH/DELETE posts, GET mine, submit, archive, POST reports)
│       ├── media/               # (Ch. 6) BFF Route Handlers (POST presign, POST [id]/confirm, GET/DELETE [id] — zero binary proxying)
│       ├── owner/               # (Ch. 6) BFF Route Handlers (GET owned listings, GET/PATCH listings/[id])
│       ├── moderation/          # (Ch. 6) BFF Route Handlers (GET queue, GET/POST posts/[id]/decisions, GET/PATCH reports, GET/PATCH claims)
│       ├── manage/              # (Ch. 7) BFF Route Handlers for Moderator/Admin CRUD (businesses, places, articles, categories/tags, events)
│       ├── admin/               # (Ch. 6) BFF Route Handlers (GET users, PATCH role/status, POST invitations, PUT/DELETE conditions override, POST refresh, GET audit-logs)
│       └── billing/             # (Ch. 6) Feature-flagged BFF Route Handlers (GET plans, GET subscriptions/me — 404 when NEXT_PUBLIC_BILLING_ENABLED=false)
├── components/
│   ├── ui/                      # Design-system primitives (Button, Badge, GlassPanel, PhotoCard, ProblemBanner)
│   ├── layout/                  # Header, Footer, MobileTabBar, LocaleSwitcher, PhotoHero, PageHero
│   ├── hero/                    # Reusable <AtmosphericHero> (weather/time/season manifest-driven)
│   ├── seo/                     # Vetted <JsonLdScript> escaping `<` -> `\u003c`
│   └── features/                # Domain-specific feature components (auth, account, conditions, content, directory, events, dashboard)
├── lib/
│   ├── api/                     # Typed fetch client, RFC 9457 parser, endpoint modules (health, auth, conditions, content, directory, events)
│   ├── atmosphere/              # Europe/Bucharest time/season resolver, ConditionSnapshot mapper, hero-registry
│   ├── auth/                    # Cookie helpers, BFF proxy, CSRF validation, session reader, RBAC route guards
│   ├── config/                  # Zod-validated env config (server + public)
│   ├── directory/               # Structured openingHours Europe/Bucharest evaluator + bbox/filter query-param serializer
│   ├── events/                  # Europe/Bucharest day grouping/formatting, filter query serializer, RFC 5545 .ics builder
│   ├── i18n/                    # Locale config (`ro`, `en`, `it`), dictionaries, helpers
│   └── seo/                     # Canonical/hreflang metadata & WebSite/Article/LocalBusiness/Event/Breadcrumb JSON-LD builders
└── middleware.ts                # Locale detection/routing + protected route checks
```

---

## 5. Chapter-by-Chapter Execution Plan (Boilerplate to Final Deploy)

| Chapter                                     | Status        | Scope                                                             | Key Deliverables                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Exit Gate (Must Pass Before Next Chapter)                                                                                                                                                                         |
| :------------------------------------------ | :------------ | :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ch. 1: Boilerplate & Foundation**         | `Implemented` | Monorepo wiring, `docs/DESIGN_SYSTEM.md` tokens, i18n, API client | Next.js App Router scaffold in `apps/web`, root `package.json` scripts updated, CSS tokens in `globals.css`, Zod env validation (`NEXT_PUBLIC_API_URL`, `API_INTERNAL_URL`, `NEXT_PUBLIC_BILLING_ENABLED`), typed fetch client (RFC 9457 + `x-request-id`), `ro`/`en`/`it` routing shell, responsive Header/Footer/MobileTabBar, `GlassPanel`, `PhotoHero` & `PhotoCard` primitives, `/api/v1/health` status check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `npm run lint`, `typecheck`, `build`, `test` pass across `packages/shared` + `apps/web`; localized shell matches `docs/design-reference.jpg` across mobile, tablet, and desktop                                   |
| **Ch. 2: Auth, Sessions & Account**         | `Implemented` | Identity, BFF cookies, RBAC guards, self-service                  | BFF Route Handlers (`/api/auth/login`, `register`, `refresh`, `logout`, `me`) using HttpOnly cookies, Google/Facebook OAuth entry hooks, `/account` (`/users/me`) profile page, change/forgot/reset password, email verification flows, role-aware route middleware (`member`, `business_owner`, `moderator`, `admin`), and blended `PageHero` (`variant="backdrop"`) imagery across all auth, account, dashboard, and unauthorized screens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Login/register/refresh-rotation/logout + protected route redirect tests pass; zero tokens in `localStorage`                                                                                                       |
| **Ch. 3: Home, Conditions & Content**       | `Implemented` | Cinematic landing page, live widgets, CMS                         | Dynamic `<AtmosphericHero>` backed by 12-asset `heroes-manifest.json` (`resolve-atmosphere.ts` + `hero-registry.ts` with time-of-day priority, per-screen distinct photos, adaptive light/medium/strong scrims, dev-only `?atmosphere=` preview), production Home (`/[locale]`) with floating live `ConditionSnapshot` glass strip (`isStale` badge + graceful fallback), dedicated `/[locale]/conditii` page, public CMS (`/[locale]/ghid`, `/ghid/[slug]`, `/ghid/categorii/[slug]`, `/ghid/etichete/[slug]`), `SlugRedirect` permanent redirect + loop guard, safe Markdown `ArticleBody`, `ro`-fallback banner, dynamic SEO/OpenGraph/JSON-LD, `robots.ts` & `sitemap.ts`                                                                                                                                                                                                                                                                                     | Stale condition fallback renders gracefully; 301 slug redirects resolve; SEO metadata & 75 Vitest tests verified                                                                                                  |
| **Ch. 4: Directory, Maps & Events**         | `Implemented` | Local businesses, geo map, calendar                               | Public Directory (`/[locale]/firme`, `/firme/[slug]`) with `<AtmosphericHero screenKey="directory">`, URL-synced `businessType`/`isFeatured`/`isVerified`/`bbox` filters, dynamic Leaflet dark-mode map (`Search this area`, bidirectional hover sync, tile fallback), `Europe/Bucharest` `openingHours` evaluator, BFF Business Claim Request flow (`/api/directory/claims/*`), Events calendar (`/[locale]/evenimente`, `/evenimente/[slug]`) with `<AtmosphericHero screenKey="events">`, `Europe/Bucharest` "Acest weekend" view, `.ics` export, `LocalBusiness`/`Event` JSON-LD, and `sitemap.ts` integration                                                                                                                                                                                                                                                                                                                                                | 104 Vitest tests (including bbox, `openingHours`, BFF claims, claim UI, events/`.ics`, and JSON-LD) + `lint`/`typecheck`/`build` verified                                                                         |
| **Ch. 5: Community, Search & Newsletter**   | `Implemented` | UGC, memorials, FTS, retention                                    | Community board (`/[locale]/comunitate`, `/comunitate/[id]`) with `<AtmosphericHero screenKey="community">`, PII-redacted public DTOs, dignified `--memorial-surface` styling, authenticated composer (`/[locale]/comunitate/nou`) with monthly small-ad quota indicator & memorial family-consent form, `/[locale]/account/postari` owner lifecycle manager, BFF `/api/community/*` handlers, Abuse Report modal, unified Romanian FTS search (`/[locale]/cautare` + Header/Mobile wiring), and Newsletter signup, double opt-in confirm, preferences & RFC 8058 unsubscribe (`PageHero` `variant="backdrop"`)                                                                                                                                                                                                                                                                                                                                                   | Quota/consent validation errors display RFC 9457 messages; Romanian diacritic search + newsletter flows verified (124 Vitest tests)                                                                               |
| **Ch. 6: Media & Role Dashboards**          | `Implemented` | S3 uploader, Owner/Mod/Admin portals                              | Reusable direct-to-S3 presigned PUT `<MediaUploader>` (wired into Business Owner listing editor & Community Post composer), role-aware `<DashboardShell>` (`noindex`, `no-store`, `PageHero` backdrop), Business Owner dashboard (`/dashboard/owner`, `/dashboard/owner/[id]` with localized translations & 7-day `openingHours` editor), Moderator Queue & Triage UI (`/dashboard/moderation`, `/reports`, `/claims` with `--memorial-surface` family-consent drawer), Admin Operations panel (`/dashboard/admin/users`, `/conditions` manual overrides, `/audit` immutable log viewer), and feature-flagged Billing stub (`/dashboard/billing` behind `NEXT_PUBLIC_BILLING_ENABLED`)                                                                                                                                                                                                                                                                            | Presigned upload flow works against mock/local adapter; RBAC hides/blocks unauthorized dashboard routes (140 Vitest tests verified)                                                                               |
| **Ch. 7: Editorial & Directory Management** | `Implemented` | Businesses, Places, Articles, Events CRUD                         | Moderator/Admin management workspace (`/[locale]/dashboard/manage/*`) with BFF routes (`/api/manage/*`) and backend `/manage` list endpoints (`GET /api/v1/{businesses,places,articles,events}/manage` with status/visibility & search filters) for creating, editing, status-transitioning, and soft-deleting **Business Listings** (`POST /api/v1/businesses`, `PATCH /:id/status`, `PATCH /:id/moderation` for `isFeatured`/`isVerified`/`ownerId`, `DELETE /:id` reusing `<OpeningHoursEditor>` & `<MediaUploader>`), **Map Places / POIs** (`/api/v1/places` with interactive Leaflet coordinate picker), **Editorial Articles & Taxonomies** (`/api/v1/articles`, `/categories`, `/tags`, safe `<ArticleBody>` live preview, `SlugRedirect` notice), and **Events** (`/api/v1/events`, `PATCH /:id/status`, `Europe/Bucharest` datetime handling), strictly validated with `@borsa/shared` `z.strictObject` schemas and guarded by `moderator`/`admin` RBAC | Moderators & Admins can create, publish, feature/verify, and archive businesses, places, articles, and events end-to-end; RBAC blocks unauthorized roles (153 Vitest tests + `lint`/`typecheck`/`build` verified) |
| **Ch. 8: Hardening, A11y & E2E**            | `Next`        | Quality, security, performance                                    | Playwright E2E suite for critical journeys (auth, search, directory, community post, moderation), WCAG 2.1 AA audit (keyboard nav, contrast over photos/hero scrims, ARIA), CSP + security headers in `next.config`, custom `404`/`500`/error boundaries with blended `PageHero` (`variant="backdrop"`), Core Web Vitals & image optimization                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Playwright E2E green against live local `apps/api`; zero console errors; Lighthouse performance/a11y targets met                                                                                                  |
| **Ch. 9: CI/CD & Final Deploy**             | `Planned`     | Production build, hosting, launch                                 | Production Next.js `standalone` Dockerfile, GitHub Actions CI/CD (lint, typecheck, build, Playwright), staging/prod deployment (`eu-central-1` / Docker Compose with Caddy or Vercel), CORS & cookie domain alignment with `apps/api`, post-deploy smoke test & rollback runbook                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Clean production deploy; health + public/auth smoke tests pass; CI merge gate green on `main`                                                                                                                     |

---

## 6. Agent Execution Protocol (Per Chapter)

1. **Scope Lock:** Instruct the agent to implement _only_ the current chapter strictly following `FRONTEND_AGENT_PLAN.md`, `docs/DESIGN_SYSTEM.md`, `docs/design-reference.jpg`, and `docs/AGENT_HANDOFF.md`.
2. **Design First (Stop for Approval):** Before writing code, require the agent to output:
   - Exact file tree under `apps/web/src/`.
   - Exact `/api/v1/*` endpoints and `@borsa/shared` schemas it will consume.
   - Server Component vs. Client Component boundaries and auth/RBAC handling.
   - Blended hero strategy (`PageHero` variant `banner` vs. `backdrop` and image source / `PAGE_HERO_IMAGES` fallback) for every new page route.
3. **Verification & Static Audit (After Approval):** Require passing output for:
   - `npm run lint --workspace=apps/web`
   - `npm run typecheck --workspace=apps/web`
   - `npm run build --workspace=packages/shared && npm run build --workspace=apps/web`
   - `npm run test --workspace=apps/web`
   - Static scan confirming `0` matches for `\bany\b` and `console\.` in `apps/web/src`.
4. **Docs Sync (Mandatory on Chapter Completion):** After verification passes, update all corresponding files in `docs/` (`docs/FRONTEND_AGENT_PLAN.md`, `docs/DESIGN_SYSTEM.md.md`, `docs/AGENT_HANDOFF.md`) to mark the completed chapter `Implemented`, advance the following chapter to `Next`, and keep directory/architecture references aligned with the current implementation.
