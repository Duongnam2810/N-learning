# AGENTS.md

Guide for AI coding assistants (Antigravity, Claude Code, Cursor, Copilot, Codex and others) and human developers working on **N-learning** — nền tảng học liệu tự học môn Tin học THCS (lớp 6–9), built on top of the **DropX Admin by DataDropX** UI shell.

---

## Mandatory AI Agent Operating Protocol (BẮT BUỘC ĐỌC TRƯỚC KHI LÀM VIỆC)

To keep implementation consistent across sessions and across all 4 phases, **every AI Agent MUST follow this workflow without exception**:

1. **Before writing any code or SQL**:
   - Read [docs/design/00-MASTER-PLAN.md](docs/design/00-MASTER-PLAN.md) (settled product decisions, English URL map, architecture & invariants).
   - Read [docs/design/PROGRESS-TRACKER.md](docs/design/PROGRESS-TRACKER.md) to identify the **Active Phase** and exact **Next Task**.
   - Read the active Phase blueprint in full:
     - Phase 1: [docs/design/01-PHASE-1-CORE-COURSES.md](docs/design/01-PHASE-1-CORE-COURSES.md)
     - Phase 2: [docs/design/02-PHASE-2-PYTHON-SANDBOX.md](docs/design/02-PHASE-2-PYTHON-SANDBOX.md)
     - Phase 3: [docs/design/03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md](docs/design/03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md)
     - Phase 4: [docs/design/04-PHASE-4-AI-INTEGRATION.md](docs/design/04-PHASE-4-AI-INTEGRATION.md)
2. **While implementing**:
   - **Never reverse settled product decisions** in `00-MASTER-PLAN.md` without explicit user approval (no free lesson-1 preview, all `/learn/*` require login; unified English URLs; clean-reset schema with no legacy exam-room proctoring/passwords; 4 course pillars including SGK KNTT 6–9; keep iSpring HTML5; mobile tap-to-select support for all drag exercises; flexible Gemini/OpenAI AI gateway with separate `school` vs `external` quotas).
   - **Strictly follow Canonical JSON Contracts** (`lesson_blocks.payload_json`, `questions.options_json`/`answer_key_json`, Python test cases, rubrics, AI prompts) so Phases 1–4 remain 100% compatible.
   - **Never skip phases** until the active phase's Definition of Done checklist is complete.
3. **After completing any task or ending a session**:
   - Run `yarn lint` and `yarn typecheck` (and `yarn build` when completing a major milestone or phase).
   - Update checkboxes, migration status, `Active Phase`/`Next Task`, and append a row to **Session Handoff Log** in [docs/design/PROGRESS-TRACKER.md](docs/design/PROGRESS-TRACKER.md).

---

## Project

**N-learning** — Self-paced Informatics (Tin học THCS lớp 6–9) learning platform covering 4 pillars: SGK Kết nối tri thức 6–9 (with integrated enrichment), Python (Algorithms/HSG + Turtle Graphics), AI for Students (Literacy, Prompt Lab, No-code ML + Socratic Tutor), and Office Skills (Word, Excel, PowerPoint practical school projects).

- **Stack**: Next.js 16 (App Router + `proxy.ts`), React 19, TypeScript (strict), Tailwind CSS v4, Supabase (PostgreSQL + Auth + RLS + Hardened Data API Grants), Cloudflare R2 (`@aws-sdk/client-s3`), TipTap v2 + KaTeX + `sanitize-html`, `fflate` (iSpring HTML5 ZIP), `exceljs`, `recharts`, `zod`, Pyodide WebAssembly (Phase 2), TensorFlow.js & Gemini/OpenAI AI Gateway (Phase 4).

## Commands

| Command            | Purpose                                         |
| ------------------ | ----------------------------------------------- |
| `yarn dev`         | Dev server on http://localhost:3000             |
| `yarn build`       | Production build                                |
| `yarn lint`        | ESLint                                          |
| `yarn typecheck`   | `tsc --noEmit`                                  |
| `yarn format`      | Prettier                                        |
| `yarn release:check` | `yarn lint && yarn typecheck && yarn build`   |
| `yarn seed:admin`  | Seed initial admin account into Supabase        |

Run `yarn lint` and `yarn typecheck` after every change.

## Where things live

- `docs/design/` authoritative Master Plan, Phase 1–4 blueprints, and `PROGRESS-TRACKER.md`
- `supabase/migrations/` clean PostgreSQL schema, RLS policies, Hardened Data API grants, RPCs, and curriculum seeds
- `app/page.tsx`, `app/courses/`, `app/verify/[code]/` public pages (landing, course catalog/syllabus, public QR certificate verification)
- `app/(auth)/` authentication routes (`/login`, `/register`, `/change-password`) with centered layout
- `app/(student)/` authenticated learner routes (`/dashboard`, `/learn/[courseSlug]/[lessonSlug]`, `/learn/[courseSlug]/test`, `/sandbox/python`, `/leaderboard`, `/showcase`, `/profile`, `/notifications`)
- `app/(admin)/admin/` teacher & admin console wrapped by the DropX sidebar and header layout
- `app/api/` server route handlers (`/api/r2/presign`, `/api/students/*`, `/api/ai/*`)
- `proxy.ts` Next.js 16 session refresh & route guard (replaces `middleware.ts`)
- `config/navigation.ts` sidebar menu, student navbar items, and breadcrumb route labels
- `config/site.ts` site metadata (`N-learning`), URL, and DropX attribution
- `components/ui/` primitives (`Button`, `Card`, `Input`, `Select`, `Textarea`, `Checkbox`, `Badge`, `Avatar`, `Skeleton`, `EmptyState`, etc.)
- `components/layout/` sidebar, header, user menu, breadcrumb, footer (`BrandCredit`)
- `lib/` Supabase clients/auth, Cloudflare R2 presigner, HTML/KaTeX sanitizer, Zod schemas, Python runner (Phase 2), AI gateway (Phase 4), `chart-theme.ts`
- `app/globals.css` all design tokens (colors, radius, shadows, chart palette, type scale)

## Conventions

### Adding a page

1. Follow the unified English URL map in `docs/design/00-MASTER-PLAN.md` (UI copy remains 100% Vietnamese).
2. Export `metadata` with a `title`; the root layout adds ` | N-learning`.
3. If the page needs state or effects, put the UI in a client component (`view.tsx` or feature component with `"use client"`) and keep `page.tsx` as a Server Component that exports `metadata`, enforces auth (`requireStudent` / `requireStaff` / `requireAdmin`), fetches data, and renders the view.
4. Start admin pages with `<PageHeader title="..." description="..." />` and register routes in `config/navigation.ts`.

### Database, Security & Supabase Rules

- **Hardened Data API Grants**: Every new table MUST enable RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`), wrap RLS helpers in `(SELECT auth.uid())` / `(SELECT app_private.<fn>())` for Postgres `initPlan` performance, AND include explicit least-privilege `GRANT` statements (`service_role`, `authenticated`, and `anon` only where public).
- **Never leak answers or secrets**: Never grant `SELECT` on `questions` (answer keys) to `student` or `anon`; grade all exercises & tests via `SECURITY DEFINER` RPCs. Never grant `SELECT` on `lesson_blocks` to `anon` (no lesson preview before login). Never expose AI API keys to the browser.
- **Anti-farming XP**: Award XP exclusively via `app_private.award_xp_with_cap` inside `SECURITY DEFINER` RPCs (`xp_source_caps` revoked from `anon, authenticated`).

### Styling

- Use theme tokens, never hard-coded hex colors: `bg-card`, `text-muted-foreground`, `border-border`, `text-primary`, `bg-success/10` and so on.
- Charts use `chartColors`, `tooltipProps` and `axisTick` from `lib/chart-theme.ts`.
- Radius scale: cards `rounded-xl`, buttons and inputs `rounded-lg`, small chips `rounded-md`, pills `rounded-full`.
- Shadows: `shadow-card` (resting), `shadow-dropdown` (menus, hover), `shadow-modal` (dialogs).
- Smallest text is `text-2xs` (11px). Do not go below it.
- Dark mode is class based (`next-themes`). `dark:` variants follow the `.dark` class, not the OS setting.

### Components, Mobile & Accessibility

- Use the form primitives (`Input`, `Select`, `Textarea`, `Checkbox`) with a `label` so the label is linked to the control.
- Icon-only buttons and links need an `aria-label`.
- Card titles render as `h2` under the page `h1`; keep heading levels in order.
- Wrap wide tables in `overflow-x-auto` and give them the `data-table` class.
- Icons come from `lucide-react`. Import each icon by name; do not import the whole library.
- Every drag-and-drop interaction (`drag_match`, `drag_order`, `fill_blank` word bank) MUST provide a full touch/keyboard fallback (tap-to-select & tap-to-place, up/down reorder buttons) for mobile students.

### Next.js 16

This version has breaking changes from older Next.js releases. Before using a Next.js API, read the matching guide in `node_modules/next/dist/docs/`.

## License rules to respect

DropX Admin is free to use under the DropX Admin License (see `LICENSE`):

- Keep the "Designed & developed by DataDropX" footer credit and its link to https://datadropx.net. Do not remove or hide `BrandCredit` in `components/layout/footer.tsx`, the student layout, the landing page, or the auth layout.
- Redistribution is allowed free of charge, including on template marketplaces, as long as the credit stays and DataDropX is named as the original author. The template itself may not be sold as a paid template, theme or UI kit.

Credit: DropX Admin is designed and developed by [DataDropX](https://datadropx.net).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
