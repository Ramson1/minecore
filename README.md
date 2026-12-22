# MineCore

MineCore is a premium crypto mining-power rental platform. The app is a single Next.js codebase that covers:

- the public marketing site and mining-machine marketplace,
- referral-gated auth and onboarding,
- the customer dashboard (contracts, wallet, deposits, withdrawals, performance, support),
- the admin / super-admin console with role-scoped "referral books" (each administrator only sees the customers registered under their own referral codes).

All projected mining output in the product is labelled estimated / illustrative and is not a guarantee. Copy links to the Mining Risk Disclosure (`/legal/mining-risk-disclosure`).

## Start here

| Document | What it is |
|---|---|
| [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) | **Start here.** Single source of truth for build status, verification evidence, blockers and resume instructions. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Canonical data model, RLS strategy, RPC workflows, plus implementation notes (section 21). |
| [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md) | Original scope, route map, RBAC matrix, design system spec and QA checklist. |
| [docs/DESIGN_RESEARCH.md](docs/DESIGN_RESEARCH.md) | Visual research sources, patterns adopted/rejected and applied design decisions. |
| [supabase/README.md](supabase/README.md) | How to apply and test the Supabase SQL. |

## Production status

As of 2026-12-20 the **demo backend is the working path**. The app builds and serves every route; Supabase SQL is authored but has not been executed yet.

- Verified: `npx tsc --noEmit --incremental false` clean, `npm run lint` clean, `npm run build` exit 0 with 58/58 pages generated, HTTP/SSR smoke across admin and customer routes PASS, RBAC book-isolation checks PASS. Details are in [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) section 4.
- Browser visual QA: a targeted browser pass for the navbar/top-spacing fix at 375/768/1440 is done (see Verification evidence, 2026-12-21 update); broader browser visual QA across all routes is still pending.
- Not yet verified: Supabase migrations/RLS execution, Supabase-mode admin/customer server actions (currently not wired to the SQL RPCs), legal/counsel review.
- Working tree is uncommitted; no commits were made.

## Stack

- Next.js 16.5.3 App Router with `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true`
- React 19.3.1
- Tailwind CSS 4.3.3 via `@tailwindcss/turbopack`
- TypeScript strict
- lucide-react icons
- `@supabase/ssr` + `@supabase/supabase-js`
- `qrcode` for deposit-address QR codes
- Charts are hand-rolled SVG (`components/charts.tsx`); machine imagery is SVG plates (`components/machine-art.tsx`), not photographs.

## Quick start

Requires Node 20.9+ (Next.js 16).

```bash
npm install
npm run dev
```

Open http://localhost:3000. No env file is needed in demo mode.

## Demo mode

When Supabase env vars are missing or `DEMO_MODE=true`, the app runs on a deterministic in-memory seeded store:

- Store: `lib/demo/store.ts` (kept on `globalThis` so mutations survive dev HMR; not for production)
- Seed: `lib/demo/seed.ts` (mulberry32 PRNG, fixed seed `20261220`)
- Demo password for every seeded account: `MineCore#2026`
- Demo email OTP: `123456` (shown in the verify-email UI in demo mode)
- Referral signup: `/r/<CODE>` redirects to `/register?ref=<CODE>`. A valid active referral code is required.

| Email | Name | Role | Scope / notes |
|---|---|---|---|
| `super@minecore.io` | Adaeze Nwosu | `super_admin` | All referral books (25 customers in seed) |
| `admin@minecore.io` | Tunde Bakare | `operations_admin` | Ref code `MC-GOLD-4821`, 8-customer book |
| `chidi@minecore.io` | Chidi Okeke | `operations_admin` | Ref code `MC-NOVA-7350`, separate 8-customer book |
| `finance@minecore.io` | Zainab Bello | `finance_admin` | Deposits, withdrawals, financial reports |
| `support@minecore.io` | Ifeoma Eze | `support` | Support queue and read-only customer context |
| `compliance@minecore.io` | Daniel Okafor | `compliance` | Withdrawal review, audit and security views |
| `analyst@minecore.io` | Grace Adeyemi | `analyst` | Read-only operational and financial views |
| `customer@minecore.io` | Amara Johnson | `customer` | Under Tunde's book (`MC-GOLD-4821`) |

The login page also shows one-click demo login buttons for four seeded accounts (super admin, Tunde, finance admin, customer).

## Route map

Build output: 51 `page.tsx` routes plus 1 route handler (`/r/[code]`), `not-found`, `robots.ts` and `sitemap.ts`.

### Public marketing (10 pages)

`/`, `/machines`, `/machines/[slug]`, `/how-it-works`, `/about`, `/faq`, `/contact`, `/legal/terms`, `/legal/privacy`, `/legal/mining-risk-disclosure`

Legal pages are structured placeholders marked "pending legal review".

### Auth (5 pages + 1 route handler)

Pages: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`

Route handler: `/r/[code]` (referral redirect to `/register?ref=<CODE>`)

Auth is self-hosted in the database (no Supabase Auth). Sign up creates the user with a hashed password, stores the accepted Terms and Conditions version, and sends a 6-digit email code. Login uses a session token in an httpOnly cookie.

### Customer dashboard (15 routes)

`/dashboard`, `/dashboard/machines`, `/dashboard/checkout/[machineId]`, `/dashboard/contracts`, `/dashboard/contracts/[id]`, `/dashboard/performance`, `/dashboard/wallet`, `/dashboard/deposit`, `/dashboard/withdraw`, `/dashboard/transactions`, `/dashboard/notifications`, `/dashboard/settings`, `/dashboard/profile`, `/dashboard/support`, `/dashboard/support/[id]`

(`docs/BUILD_PLAN.md` listed 14 routes; `/dashboard/marketplace` ships as `/dashboard/machines` and `/dashboard/profile` was added.)

### Admin console (21 routes)

- Overview: `/admin`
- Customers: `/admin/customers`, `/admin/customers/[id]`
- Mining: `/admin/machines`, `/admin/machines/new`, `/admin/machines/[id]`, `/admin/contracts`, `/admin/contracts/[id]`, `/admin/operations`
- Finance: `/admin/deposits`, `/admin/withdrawals`, `/admin/reports`
- Governance: `/admin/activity`, `/admin/audit`, `/admin/notifications`, `/admin/support`, `/admin/support/[id]`, `/admin/security`
- Administration: `/admin/users`, `/admin/roles`, `/admin/settings`

### System routes

- `app/not-found.tsx` (branded 404, static year 2026)
- `app/error.tsx`, `app/global-error.tsx`
- `app/robots.ts` (`/robots.txt`), `app/sitemap.ts` (`/sitemap.xml`)
- `proxy.ts` (Next.js 16 Proxy: Supabase cookie refresh; passes through in demo mode or when Supabase is not configured)

## Environment variables

Matches `.env.example`. All five are optional for demo mode.

| Variable | Required | Purpose |
|---|---|---|
| `DEMO_MODE` | No | `true` forces the in-memory demo backend. Demo mode is also used automatically when Supabase URL/key are missing. Set `false` (with Supabase vars) to use the database (`supabase/seed.db`) and its self-hosted auth. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase mode | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Supabase anon/publishable key. Not used by the self-hosted auth system. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase mode | Server-only privileged key for the `minecore_*` tables and RPCs. Never prefix with `NEXT_PUBLIC_` and never import in client components. |
| `EMAIL_PROVIDER` | No | `brevo` or `resend`. Empty = pick whichever key is set. Without a key, email codes are written to the server log (preview mode). |
| `EMAIL_FROM` | No | Sender address for verification and reset codes (default `MineCore <noreply@minecore.io>`). |
| `BREVO_API_KEY` | No | Brevo API key. Free tier: 300 emails/day (about 9,000/month). |
| `RESEND_API_KEY` | No | Resend API key. Free tier: 3,000 emails/month. |
| `NEXT_PUBLIC_APP_URL` | No | App origin used for metadata base and links (default `http://localhost:3000`). |

## Supabase backend

The database bootstrap is **one idempotent file**: [`supabase/seed.db`](supabase/seed.db).

- Paste the whole file into Supabase Dashboard -> SQL Editor and run it. Re-running it is safe.
- Every table starts with `minecore_` (26 tables). It also creates the functions, the view `minecore_v_customer_summary`, row-level security, and the 4 storage buckets (`minecore-avatars`, `minecore-machine-images`, `minecore-deposit-proofs`, `minecore-ticket-attachments`).
- Auth is inside the database: `minecore_sessions` (session tokens), `minecore_email_codes` (verification and reset codes), `minecore_login_events` (lockout), `minecore_legal_documents` and `minecore_terms_acceptances` (accepted Terms and Conditions).
- Finance functions: deposit create/review, withdrawal request/review, contract purchase/accrue/expire/cancel, and subscription expiry (`minecore_expire_contracts`, `minecore_process_subscriptions`).
- Starter accounts: `super@minecore.io` (super admin) and `admin@minecore.io` (operations admin), password `MineCore#2026`. Change these before going live.
- Setup steps, env vars and tests: [supabase/README.md](supabase/README.md)
- Design spec and deviation notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (section 16 spec, section 21 implementation notes)

Status:

- `supabase/seed.db` was verified against PGlite (Postgres in WebAssembly): `node scripts/test-seed-db.mjs` -> PASS, 68 checks (schema, auth, deposits, withdrawals, purchases, subscriptions, expiry, RLS).
- It was **not yet run on a hosted Supabase project**.
- In Supabase mode, auth, the public contact form and the admin support contact list use the `minecore_*` tables/functions. Other admin/customer server actions in `lib/actions/*.ts` still use the demo backend.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on http://localhost:3000 |
| `npm run build` | Production build (Turbopack) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npx tsc --noEmit --incremental false` | Type-check without writing `tsbuildinfo` |
| `node scripts/test-seed-db.mjs` | Run 68 checks on `supabase/seed.db` with PGlite (no Docker needed) |

## Verification evidence (2026-12-20)

- `npx tsc --noEmit --incremental false` - exit 0, 0 errors.
- `npm run lint` - exit 0, 0 errors, 0 warnings (2026-12-20 run; see the 2026-12-21 update for the latest lint/build state).
- `npm run build` - exit 0; Next.js 16.5.3 (Turbopack); Cache Components and Partial Prefetching enabled; 58/58 pages generated; admin routes are Partial Prerender; `Proxy (Middleware)` present.
- HTTP/SSR smoke on a live dev server (port 3000):
  - all public routes returned 200 (`/`, `/machines`, `/how-it-works`, `/about`, `/faq`, `/contact`, `/legal/*`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`);
  - `/r/MC-GOLD-4821` returned 307 to `/register?ref=MC-GOLD-4821`; an unknown route returned 404; `/dashboard` and `/admin` redirect anonymous visitors to `/login`.
- Authenticated smoke:
  - super admin: all 21 admin routes returned 200, including detail pages `/admin/customers/cus_019`, `/admin/machines/mac_s21`, `/admin/contracts/ctr_049`, `/admin/support/tkt_003`; reports rendered 6 KPI cards and 6 charts with no NaN/undefined; roles matrix showed 6 roles x 23 permissions = 138 checkboxes with `super_admin` locked;
  - customer: all dashboard routes returned 200, including `/dashboard/checkout/mac_s21`;
  - book isolation: Tunde (8 customers) and Chidi (8 customers) have disjoint books (0 overlap); super admin sees 25 customers; Tunde requesting Chidi's customer `cus_009` got 404; Tunde visiting `/admin/reports` or `/admin/users` got 307 to `/admin?denied=1`; finance can open `/admin/reports`;
  - mutations: "Mark all read" on super admin notifications moved unread 3 -> 0 and persisted; `/admin/settings` is editable for super admin with 12 Save buttons.
- Scope note: these smoke checks were HTTP/SSR-level (GET plus server-action POST), **not** real browser rendering. Browser MCP was not attached in that session; see the 2026-12-21 update below for the targeted browser pass.

### 2026-12-21 update - browser-verified navbar/top-spacing fix

- Fixed the fixed-navbar top gap: marketing `<main>` top padding (`pt-20 sm:pt-24`) was removed and moved into hero inner padding (inner pages keep their previous content position; home hero content stays vertically centred — h1 300px vs 344px before at 1440), so dark heroes now start at the top under the 56-58px header with no light strip; the dashboard/admin top bar now spans `left-0 right-0` beside the sidebar and `<main>` top padding matches the header. Files: `app/(marketing)/layout.tsx`, `app/(marketing)/page.tsx`, `app/(marketing)/machines/[slug]/page.tsx`, `app/(marketing)/legal/layout.tsx`, `components/visual/page-hero.tsx`, `components/app-shell.tsx`, `app/(marketing)/not-found.tsx` (new marketing-scoped 404 boundary so `/machines/<unknown>` no longer double-headers under the fixed navbar).
- Browser QA (Playwright MCP, dev server port 3099, 375x812 / 768x1024 / 1440x900): all 10 marketing routes have `main` paddingTop 0, first hero section top = 0, h1 below the header, no horizontal overflow; header stays fixed at top=0 from scroll 0 to bottom; `/dashboard` and `/admin` header spans 276-1440 at 1440 (64-1440 collapsed), 0-768, 0-375, `main` paddingTop 96px (80px at 375); `/login` unchanged; `/machines/<unknown-slug>` renders the marketing 404 (1 header, dark section at top, h1 347/331/267 at 1440/768/375) and `/this-does-not-exist` still returns 404 with the standalone root page; 375px mobile menu and skip link work.
- `npx tsc --noEmit --incremental false` exit 0; `npm run lint` exit 0, 0 problems on the latest run (an earlier pass reported 1 pre-existing warning in `components/auth/auth-forms.tsx:484`, no longer emitted); `npm run build` exit 0, 58/58 pages; build re-run after adding the 404 boundary: exit 0, 58/58 pages.
- Screenshots and raw report: `C:\Users\Black-Box\AppData\Local\Temp\opencode\minecore-nav-fix\`; 404 boundary captures: `C:\Users\Black-Box\AppData\Local\Temp\opencode\minecore-marketing-404\`.
- Pre-existing findings seen during this pass (not caused by the fix, still open): home SpecTicker hydration mismatch (`components/visual/ticker.tsx`), nested `<a>` in the mobile app-shell header, dev-only `new Date()` unstable-value message on `/dashboard` and `/admin`, `/login` `searchParams` outside Suspense message, dev-only Next.js overlay badge overlapping the 375px hamburger, home PageFallback light skeleton under the transparent home header.

### 2026-12-22 update - self-hosted auth and `seed.db`

- Added `supabase/seed.db`: all `minecore_*` tables, functions, RLS, 4 storage buckets and seed data (permissions, settings, legal documents, machines, 2 admin accounts).
- Replaced Supabase Auth with database auth: sign up, email verification code, forgot/reset password, login lockout and cookie sessions. Sign up requires ticking the Terms and Conditions checkbox and records the accepted version (`terms.acceptedAt`).
- Added email sending by Brevo or Resend (server log in preview mode) in `lib/email.ts`.
- Added `scripts/test-seed-db.mjs`: PASS, 68 checks. Auth browser end-to-end test (register, terms required, verify code, reload, logout, login, forgot/reset, admin login): 20 passed, 0 failed. `npx tsc --noEmit --incremental false` exit 0; `npx eslint` on changed files exit 0.
- Fixed a Next.js prerender error (`Date.now()` check during prerender) with `await io()` on auth/marketing pages, and kept form values after a failed submit.
- Not verified: `seed.db` on a hosted Supabase project; email delivery with a real Brevo/Resend key; browser visuals of the new legal/auth pages.

## Known limitations and next steps

1. `supabase/seed.db` has been tested on PGlite only. Run it in the Supabase SQL Editor and check the result before relying on it.
2. In Supabase mode only auth, the contact form and the admin support contact list use the SQL tables/functions; other admin/customer server actions in `lib/actions/*.ts` still use the demo backend.
3. Broader browser visual QA across all routes (console/hydration cleanup, network, keyboard) is still pending; targeted browser QA for the navbar/top-spacing fix and the marketing 404 boundary is complete (2026-12-21).
4. Image generation was unavailable during the build; machine and brand art are SVG plates (`components/machine-art.tsx`, `components/logo.tsx`), not photos.
5. No SMTP configured and deposit addresses/bank details are demo placeholders (SQL placeholders are prefixed `DEMO-`). Replace from `/admin/settings` before accepting real money.
6. Legal pages (terms, privacy, mining risk disclosure) are structured placeholders that need operator/counsel review.
7. No commits have been made; the working tree is uncommitted by instruction.

## Project docs

- [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md)
- [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DESIGN_RESEARCH.md](docs/DESIGN_RESEARCH.md)
- [supabase/README.md](supabase/README.md)

## Content rules for future work

- Never claim guaranteed profits or use risk-free / certainty language. Projected outputs are estimated and illustrative, with links to `/legal/mining-risk-disclosure`.
- Do not invent testimonials, statistics, school/partner names or logos. Demo accounts and records are clearly seeded demo data.
- Staff accounts are created only by super-admin invitation; customers register only through a valid admin referral code.
