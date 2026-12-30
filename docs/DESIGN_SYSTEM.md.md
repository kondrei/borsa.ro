# Borșa.ro — UI & Visual Design System ("Dark-Mode Mountain Cinema")

Use `docs/design-reference.jpg` as the visual north star and enforce the tokens, blending rules, and responsive patterns below across all `apps/web` chapters.

> **Docs Progress Reminder:** Whenever a prompt instructs you to read instructions from `docs/`, **always update current progress and structure** in the `docs/` files before finishing.

## 1. Core Aesthetic Philosophy

- **Photography is the hero; UI chrome stays quiet.** Use a deep midnight-navy/charcoal canvas so alpine photography, warm chalet lights, and live status indicators pop without eye strain.
- **Text blends into photos via atmospheric scrims**, never via harsh solid boxes sitting under photos or clunky drop shadows.
- **Pleasing breathing room:** Generous card radii (`rounded-2xl`), consistent spacing scale, crisp typography with full Romanian diacritics (`ă, â, î, ș, ț`).

## 2. Color Tokens (CSS Variables / Tailwind Theme)

Define these semantic tokens in `apps/web/src/app/globals.css` (do not scatter arbitrary hex values in components):

| Token                | Hex / Value                 | Usage                                                                      |
| :------------------- | :-------------------------- | :------------------------------------------------------------------------- |
| `--bg-canvas`        | `#090E16`                   | Page background canvas                                                     |
| `--bg-surface`       | `#111827`                   | Elevated panels, inner-page cards, modals, forms                           |
| `--bg-surface-hover` | `#1A2436`                   | Hover state for dark panels and table rows                                 |
| `--glass-bg`         | `rgba(15, 23, 42, 0.58)`    | Floating status widgets, top navbar, hero pills (`backdrop-blur-md`)       |
| `--glass-border`     | `rgba(255, 255, 255, 0.12)` | Crisp 1px hairline borders on glass cards & inputs                         |
| `--text-primary`     | `#F8FAFC`                   | Display titles, headings, primary labels                                   |
| `--text-secondary`   | `#CBD5E1`                   | Body copy, subtitles, card metadata                                        |
| `--text-muted`       | `#94A3B8`                   | Timestamps, captions, helper text                                          |
| `--accent-alpine`    | `#38BDF8`                   | Primary interactive links, active tabs, snow/weather icons                 |
| `--accent-warm`      | `#F59E0B`                   | Featured business badges, subtle twilight highlights, caution/`isStale`    |
| `--status-open`      | `#22C55E`                   | Open roads (Pasul Prislop), active ski lifts (pair with subtle outer glow) |
| `--status-warn`      | `#F59E0B`                   | Weather/road caution, stale cached data (`isStale: true`)                  |
| `--status-closed`    | `#EF4444`                   | Road closures, destructive actions, RFC 9457 error banners                 |
| `--memorial-surface` | `#141923`                   | Dedicated muted slate surface for `memorial` posts (no bright accents)     |

## 3. Typography & Hierarchy

- **Font Family:** Load `Plus Jakarta Sans` (display/headings) and `Inter` (body/UI) via `next/font/google` with `subsets: ['latin', 'latin-ext']` so Romanian diacritics render cleanly.
- **Big, Pleasing Titles:**
  - Hero Title (`h1`): `font-bold tracking-tight text-white` using fluid sizing `text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[1.05]`.
  - Hero Subtitle: `text-[clamp(1.125rem,2vw,1.625rem)] font-medium text-slate-200/90`.
  - Section Headings (`h2`): `text-2xl md:text-3xl font-semibold tracking-tight text-slate-50`.
- **Tabular Numerals:** Always apply `tabular-nums` to temperatures (`-4°C`), snow depth (`45 cm`), opening hours, and prices.

## 4. Photo & Text Blending Rules (Mandatory)

- **Full-Bleed Hero:**
  - Use `next/image` with `fill`, `priority`, and `object-cover`.
  - Apply two smooth overlays so the photo melts seamlessly into the page and keeps text legible:
    1. Bottom canvas fade: `bg-gradient-to-t from-[#090E16] via-[#090E16]/45 to-transparent`
    2. Left text-readability scrim: `bg-gradient-to-r from-[#090E16]/75 via-[#090E16]/25 to-transparent`
- **Dynamic Atmospheric Hero (`<AtmosphericHero>` — Ch. 3+):**
  - Reusable component (`apps/web/src/components/hero/atmospheric-hero.tsx`) backed by `apps/web/public/images/heroes/heroes-manifest.json` and `apps/web/src/lib/atmosphere/` (`resolve-atmosphere.ts`, `hero-registry.ts`).
  - Automatically adapts to Borșa's live `Europe/Bucharest` time of day (`dawn`/`day`/`dusk`/`night`), season (`winter`/`spring`/`summer`/`autumn`), and live `ConditionSnapshot` weather (`clear`/`cloudy`/`rain`/`snow`/`fog_mist`/`storm`), prioritizing `timeOfDay` so night views always select night/twilight imagery while assigning a distinct photo per `screenKey` (`home`, `conditions`, `guides`, `category`, `tag`, plus `directory`, `events`, `community`, `search`, `account`).
  - Uses calibrated translucent adaptive scrims (`alpine-scrim-bottom-light/medium/strong`, `alpine-scrim-left-light/medium/strong`, and subtle `alpine-scrim-top`) plus a soft text drop shadow so hero photography stays bright and vivid while blending smoothly into `--bg-canvas` (`#090E16`).
  - Displays a bottom-right photographer credit pill only when `credit.photographerName` is present and `credit.isAiPlaceholder` is not `true`.
- **Inner-Page Blended Hero (`PageHero` — Auth, Account & Dashboards):**
  - Every inner route (auth, account, articles, directory, events, community, search, newsletter, dashboards, unauthorized, and error boundaries) MUST render a blended alpine hero via `PageHero` (`apps/web/src/components/layout/page-hero.tsx`), extending `-mt-16` behind the sticky translucent header and dissolving seamlessly into `--bg-canvas` (`#090E16`).
  - **`variant="backdrop"`:** Use for centered cards, forms, account, dashboards, and status pages. The hero photo spans the top atmospheric zone with `alpine-scrim-top` + `alpine-scrim-backdrop` so it melts smoothly behind frosted dark cards (`bg-[var(--bg-surface)]/85 backdrop-blur-xl`).
  - **`variant="banner"`:** Use for editorial, directory, events, community, and search pages. Renders a compact full-bleed title banner with `alpine-scrim-top`, `alpine-scrim-bottom`, and `alpine-scrim-left` above the main content grid.
  - Use entity cover photos when available (e.g. article or business `MediaAsset`), and fall back to thematic presets from `PAGE_HERO_IMAGES`.
- **Photo-Forward Cards (Guides, Directory, Events, Categories):**
  - Rounded full-bleed photo container (`rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-[16/10] relative group`).
  - Subtle image zoom on hover (`group-hover:scale-105 transition-transform duration-500 ease-out`, disabled under `prefers-reduced-motion`).
  - Overlaid bottom gradient (`bg-gradient-to-t from-[#090E16]/95 via-[#090E16]/45 to-transparent`) with crisp white title + 1-line subtitle anchored at the bottom-left (`p-4 md:p-5`).
  - **Missing-Photo Fallback:** If a listing or community post has no uploaded image, render a tasteful dark alpine topographic/gradient placeholder surface—never a broken image box or harsh white rectangle.

## 5. Responsive Layout & Breakpoints (Mobile / Tablet / Desktop)

Design mobile-first and verify all three breakpoints (`390px`, `768px`, `1280px+`):

- **Desktop (`lg` / `1024px+`):**
  - Sticky translucent top navbar (`h-16 bg-[#090E16]/70 backdrop-blur-md border-b border-white/10`): Logo (`BORȘA.RO`) left → primary links (`Condiții Live`, `Ghid Turistic`, `Firme & Servicii`, `Comunitate`, `Evenimente`) → compact dark-glass search bar, `+ Adaugă Anunț` button, and `RO | EN | IT` switcher on the right.
  - Hero with left-aligned oversized title; **3-column floating glass live-conditions bar** (Pasul Prislop, Pârtia Olimpică, Vreme Live) overlapping the lower hero transition.
  - **4-column** photo-card grid below (`gap-5`).
- **Tablet (`md` / `768px–1023px`):**
  - Compact top bar: Logo left, inline search center, hamburger menu + `+ Adaugă` pill right.
  - Live conditions bar adapts to a **2-column glass grid** (3rd card spans full width or scrolls smoothly).
  - Photo cards switch to a **2-column grid** (`gap-4`).
- **Mobile (`< 768px`):**
  - Minimal top header: Logo left, search icon + menu trigger right (keep header uncluttered).
  - Hero title scales cleanly without wrapping awkwardly; live conditions render as a compact **2×2 frosted glass tile grid** directly below the hero focal area.
  - Photo cards render in a clean **2-column compact grid** (for categories/highlights) or **1-column wide photo cards** (for articles/listings).
  - **Fixed Bottom Tab Bar (`md:hidden`):** Frosted dark glass bar (`pb-[env(safe-area-inset-bottom)]`) with 5 thumb-reachable icons: `Acasă`, `Căutare`, `+ Postează`, `Evenimente`, `Cont`.

## 6. Inner Pages & Domain-Specific Rules

- **Long-Form Articles:** Constrain prose width to `max-w-3xl`, increase line-height (`leading-relaxed`), and use `#E2E8F0` (soft off-white, not pure `#FFFFFF`) for long paragraphs to prevent dark-mode eye fatigue.
- **Live Conditions (`ConditionSnapshot`):** Show a subtle pulsing status dot (`open` = emerald, `caution` = amber, `closed` = red) and timestamp. If `isStale: true`, display an amber "Date din cache" badge without breaking the card layout.
- **Memorial Notices (`anunțuri de deces`):** Render on `--memorial-surface` with hairline muted borders, restrained typography, and zero bright neon glows, badges, or promotional accents.
- **Forms, Auth & Dashboards (Owner / Moderator / Admin):** Wrap pages in `PageHero` (`variant="backdrop"`) and use frosted dark surface cards (`bg-[var(--bg-surface)]/85 backdrop-blur-xl`), crisp `1px` borders (`--glass-border`), clear sky-blue focus rings (`focus-visible:ring-2 focus-visible:ring-sky-400`), and inline RFC 9457 error banners with `x-request-id` support.
- **Interactive Geo Maps (Directory & Event Venues):** Load Leaflet dynamically (`ssr: false`) with dark-filtered OpenStreetMap tiles (`tile.openstreetmap.org`) matching `--bg-canvas` (`#090E16`), custom CSS `.borsa-leaflet-container` / `.borsa-leaflet-popup` overrides in `globals.css`, warm amber pins (`--accent-warm`) for `isFeatured` listings, and alpine sky pins (`--accent-alpine`) for standard listings.

## 7. Accessibility & Performance Guardrails

- Maintain **WCAG 2.1 AA** contrast (`>= 4.5:1` body text, `>= 3:1` large display titles) over both solid surfaces and gradient-scrimmed photos.
- Respect `prefers-reduced-motion` on all image hover zooms, glass transitions, and live-dot pulses.
- Never load full-resolution unoptimized images; use `next/image` with responsive `sizes` attributes.
