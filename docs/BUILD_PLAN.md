# MineCore - Build Plan

Status: **PLANNING COMPLETE / PHASE 1 IN PROGRESS (partial)**
Owner: orchestrator (delivery), organizer (plan), builder (implementation), qa-reviewer (gate)
Last updated: 2026-12-20
Companion docs: `PROJECT_PROGRESS.md` (live checklist), `docs/ARCHITECTURE.md` (database design)

> **Live tree note (verified 2026-12-20).** A parallel builder session has begun Phase 1 in the working tree (uncommitted): dependencies `@supabase/ssr`, `@supabase/supabase-js`, `lucide-react`, `clsx`, `tailwind-merge`, `qrcode` installed; `lib/types.ts`, `lib/constants.ts`, `lib/utils.ts` created; `app/globals.css` rewritten with brand tokens and glass utilities. `app/layout.tsx`, `app/page.tsx` and all pages remain scaffold/default or absent. This plan preserves that work and reconciles it in P1-16 (domain types) and the P1 review tasks. `PROJECT_PROGRESS.md` holds the authoritative statuses.

MineCore is a premium cryptocurrency mining power rental platform. MineCore owns the hardware and rents capacity through fixed-term contracts. Customers are enrolled under an admin through a referral code; admins only see their own customers. A super admin has full control. The product must never imply guaranteed profit.

---

## 1. Scope and non-negotiables

### In scope (MVP)

- Public marketing site, machine marketplace, machine details, legal and risk pages.
- Supabase email/password auth with required admin referral code, email/OTP verification, password reset.
- Customer dashboard: overview, marketplace, checkout, contracts, performance, wallet, deposit, withdraw, transactions, notifications, profile/settings, support.
- Admin dashboard: overview, customers, machines CRUD, contracts, operations, deposits, withdrawals, financial reports, activity, audit, notifications, support, admin users, roles/permissions, settings, security.
- Six staff roles with capability-based permissions, strict admin isolation, append-only audit trail.
- Realistic demo data, loading/empty/error states, responsive tables-to-cards, charts, status badges, accessible contrast, 44px touch targets, tabular numerals.

### Out of scope (explicitly)

- Real payment processor or on-chain deposit monitoring. Deposits are proof-upload + admin review; withdrawals are manual payout + `mark_paid`.
- KYC document upload and automated identity verification.
- Live mining telemetry from actual ASICs. Performance data is contract accrual + demo operations data.
- Native mobile apps, multi-language, dark mode, public user-to-user features.
- Email marketing automation beyond transactional notifications.
- Guaranteed returns, yield promises, or "profit calculator" language that implies certainty.

### Non-negotiables

1. **Referral-only signup.** No valid admin code, no account. Enforced in the auth trigger, not just the UI.
2. **Admin isolation.** An admin sees only customers where `profiles.admin_id = auth.uid()`. Super admin sees all. Enforced in RLS.
3. **Append-only audit.** Every admin mutation is recorded; `audit_logs` has no update/delete path for any API role.
4. **Honest numbers.** Every projected figure is labelled estimated/projected, with a variance note and a risk disclosure link.
5. **Brand discipline.** Deep Navy `#102A46`, Midnight `#091B2E`, Royal Blue `#174B78`, Luxury Gold `#B58A4A`, Champagne Gold `#D9B66F`, Bronze `#8B683E`; backgrounds `#F5F7FA`/`#FFFFFF`; text `#172334`/`#788596`; border `#E6EAF0`; success `#16A36A`; warning `#E5A13B`; error `#D94C4C`.
6. **No fabricated product UI.** Screens and machine imagery must be real renders/photos or clearly illustrative plates. No fake testimonials, statistics, school names, logos or urgency.
7. **Reproducible.** Every phase writes a manifest with inputs, outputs, checksums and checks.

---

## 2. Stack and platform constraints

| Item | Value |
|---|---|
| Framework | Next.js `16.5.3`, App Router |
| React | `19.3.1` |
| Styling | Tailwind CSS `4.3.3` via `@tailwindcss/turbopack` (CSS-first `@theme`, no `tailwind.config.js`) |
| Language | TypeScript strict, path alias `@/*` -> repo root |
| Backend | Supabase (Postgres, Auth, Storage, RLS, pg_cron) |
| Icons | `lucide-react` (installed, ^1.94.0) |
| Fonts | Manrope (headings) + Inter (body), `next/font/google`, variable CSS vars |
| Charts | Recharts 3 client components (fallback: hand-rolled SVG, see R-05) |
| Forms | Server Actions + `useActionState` + Zod + React Hook Form for complex forms |
| Toasts | `sonner` |
| Dates | `date-fns` + `Intl` |
| Tests | `next build`, `tsc --noEmit`, ESLint, Playwright (E2E), SQL test script for RLS |
| Installed so far (2026-12-20) | `@supabase/ssr ^0.12.7`, `@supabase/supabase-js ^2.120.1`, `lucide-react ^1.94.0`, `clsx ^2.1.1`, `tailwind-merge ^3.7.3`, `qrcode ^1.5.4`, `@types/qrcode ^1.5.6` |
| Still to install (P1-01) | `zod`, `react-hook-form`, `@hookform/resolvers`, `class-variance-authority`, `@radix-ui/*` (or shadcn CLI), `recharts`, `sonner`, `date-fns`, `server-only`; dev: `@playwright/test`, `vitest` (optional) |

### Next 16.5.3 behaviours that shape this build

- `cacheComponents: true` and `partialPrefetching: true` are enabled in `next.config.ts`. Dynamic data is request-time by default. Anything reading `cookies()`, `headers()`, `params` or `searchParams` must sit behind a `<Suspense>` boundary or the build fails.
- `use cache` + `cacheLife` + `cacheTag` for public catalog reads. `'use cache: private'` for session-derived reads that must not enter a server cache.
- `middleware.ts` is deprecated and renamed `proxy.ts`; Proxy defaults to the Node.js runtime. Supabase session refresh belongs there.
- Route segment `runtime` export is not allowed under `cacheComponents`. Everything runs on the Node.js runtime.
- `params` and `searchParams` are Promises. Use generated `PageProps` / `LayoutProps` helpers where available.
- `partialPrefetching` prefetches one App Shell per route. `<Link prefetch={true}>` only on high-intent CTAs (machine detail -> checkout).
- `experimental.authInterrupts` is available (canary-flagged) for `forbidden()` / `unauthorized()`. Optional; see D-14.
- `experimental.agentFeedback` is enabled. Do not remove generated `AGENTS.md` blocks.

---

## 3. Architecture overview

```
Browser
  |
  |-- proxy.ts (Supabase session refresh, coarse route protection)
  |
  |-- app/(marketing)  static shell + cached catalog reads
  |-- app/(auth)       public auth forms, server actions
  |-- app/(customer)   dynamic, customer-guarded dashboard
  |-- app/(admin)      dynamic, staff-guarded dashboard + permissions
  |-- app/auth/*       route handlers (OTP/code exchange)
  |-- app/r/[code]     referral redirect route handler
  |
  |-- Server Components -> lib/data/* -> Supabase (RLS, anon key + user JWT)
  |-- Server Actions    -> lib/actions/* -> RPC / table writes -> revalidateTag
  |-- Client Components -> lib/supabase/client.ts (browser, anon key)
  |
Supabase
  |-- Postgres + RLS (source of truth for authorization)
  |-- Auth (email/password, OTP, recovery)
  |-- Storage (machine images, avatars, deposit proofs, ticket attachments)
  |-- pg_cron (hourly accrual)
```

Design rules:

- **Server-first.** Data is fetched in Server Components. Client components receive serialized props and handle interaction only.
- **Authorization is server-side and database-side.** Layout guards are UX; RLS is the authority. No client-only role checks.
- **One data-access layer.** Pages never call `supabase.from()` inline. They call `lib/data/*` functions that return typed domain objects.
- **Mutations via Server Actions.** Money/status workflows call Postgres RPCs so they are atomic and auditable. CRUD calls tables with RLS + audit triggers.
- **URL is state.** Filters, sort, pagination and tabs live in `searchParams`, so views are shareable and back-button correct.
- **No client secrets.** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` reach the browser. Service role is server-only in `lib/supabase/admin.ts`.

---

## 4. Route map and route groups

Route groups do not change URLs. `app/page.tsx` from the scaffold is replaced by `app/(marketing)/page.tsx` in Phase 2; the scaffold's Geist fonts, metadata and demo page are removed in Phase 1.

### 4.1 Public and auth routes

| Route | File | Page | Phase |
|---|---|---|---|
| `/` | `app/(marketing)/page.tsx` | Home | 2 |
| `/machines` | `app/(marketing)/machines/page.tsx` | Mining Machines marketplace | 2 |
| `/machines/[slug]` | `app/(marketing)/machines/[slug]/page.tsx` | Machine Details | 2 |
| `/how-it-works` | `app/(marketing)/how-it-works/page.tsx` | How It Works | 2 |
| `/about` | `app/(marketing)/about/page.tsx` | About | 2 |
| `/faq` | `app/(marketing)/faq/page.tsx` | FAQ | 2 |
| `/contact` | `app/(marketing)/contact/page.tsx` | Contact | 2 |
| `/legal/terms` | `app/(marketing)/legal/terms/page.tsx` | Terms | 2 |
| `/legal/privacy` | `app/(marketing)/legal/privacy/page.tsx` | Privacy | 2 |
| `/legal/mining-risk-disclosure` | `app/(marketing)/legal/mining-risk-disclosure/page.tsx` | Mining Risk Disclosure | 2 |
| `/login` | `app/(auth)/login/page.tsx` | Login | 3 |
| `/register` | `app/(auth)/register/page.tsx` | Register with referral code | 3 |
| `/forgot-password` | `app/(auth)/forgot-password/page.tsx` | Forgot Password | 3 |
| `/reset-password` | `app/(auth)/reset-password/page.tsx` | Reset Password | 3 |
| `/verify-email` | `app/(auth)/verify-email/page.tsx` | Email/OTP Verification | 3 |
| `/r/[code]` | `app/r/[code]/route.ts` | Referral redirect | 3 |
| `/auth/callback` | `app/auth/callback/route.ts` | PKCE code exchange | 3 |
| `/auth/confirm` | `app/auth/confirm/route.ts` | OTP / email link confirmation | 3 |

### 4.2 Customer routes

| Route | File | Page |
|---|---|---|
| `/dashboard` | `app/(customer)/dashboard/page.tsx` | Overview |
| `/dashboard/marketplace` | `.../marketplace/page.tsx` | Mining Marketplace |
| `/dashboard/checkout/[machineId]` | `.../checkout/[machineId]/page.tsx` | Rental Checkout |
| `/dashboard/contracts` | `.../contracts/page.tsx` | My Mining Contracts |
| `/dashboard/contracts/[id]` | `.../contracts/[id]/page.tsx` | Contract Detail |
| `/dashboard/performance` | `.../performance/page.tsx` | Mining Performance |
| `/dashboard/wallet` | `.../wallet/page.tsx` | Wallet |
| `/dashboard/deposit` | `.../deposit/page.tsx` | Deposit (crypto + bank) |
| `/dashboard/withdraw` | `.../withdraw/page.tsx` | Withdraw |
| `/dashboard/transactions` | `.../transactions/page.tsx` | Transactions |
| `/dashboard/notifications` | `.../notifications/page.tsx` | Notifications |
| `/dashboard/settings` | `.../settings/page.tsx` | Profile & Settings |
| `/dashboard/support` | `.../support/page.tsx` | Support Tickets |
| `/dashboard/support/[id]` | `.../support/[id]/page.tsx` | Ticket Detail |

### 4.3 Admin routes

| Route | File | Page |
|---|---|---|
| `/admin` | `app/(admin)/admin/page.tsx` | Overview |
| `/admin/customers` | `.../customers/page.tsx` | Customers |
| `/admin/customers/[id]` | `.../customers/[id]/page.tsx` | Customer Detail (tabs) |
| `/admin/machines` | `.../machines/page.tsx` | Mining Machines list |
| `/admin/machines/new` | `.../machines/new/page.tsx` | Create machine |
| `/admin/machines/[id]` | `.../machines/[id]/page.tsx` | Edit machine |
| `/admin/contracts` | `.../contracts/page.tsx` | Mining Contracts |
| `/admin/contracts/[id]` | `.../contracts/[id]/page.tsx` | Contract Detail |
| `/admin/operations` | `.../operations/page.tsx` | Mining Operations |
| `/admin/deposits` | `.../deposits/page.tsx` | Deposits |
| `/admin/withdrawals` | `.../withdrawals/page.tsx` | Withdrawals approval |
| `/admin/reports` | `.../reports/page.tsx` | Financial Reports |
| `/admin/activity` | `.../activity/page.tsx` | Activity Logs |
| `/admin/audit` | `.../audit/page.tsx` | Audit Trail |
| `/admin/notifications` | `.../notifications/page.tsx` | Notifications |
| `/admin/support` | `.../support/page.tsx` | Support Tickets |
| `/admin/support/[id]` | `.../support/[id]/page.tsx` | Ticket Detail |
| `/admin/users` | `.../users/page.tsx` | Admin Users |
| `/admin/roles` | `.../roles/page.tsx` | Roles & Permissions |
| `/admin/settings` | `.../settings/page.tsx` | System Settings |
| `/admin/security` | `.../security/page.tsx` | Security & Monitoring |

### 4.4 System routes

`app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/forbidden.tsx`, `app/unauthorized.tsx`, per-group `loading.tsx`, per-group `error.tsx`.

### 4.5 Navigation shells

- Marketing: sticky glass header (logo, Machines, How It Works, About, FAQ, Contact, Login/Register or Dashboard), footer with legal + risk links, mobile sheet menu.
- Auth: split layout - brand/glass panel with risk note + form card. No marketing header.
- Customer: desktop fixed sidebar (240px) + topbar; mobile topbar + bottom nav (Overview, Marketplace, Contracts, Wallet, More). Safe-area padding.
- Admin: desktop collapsible sidebar grouped by function (Overview, Customers, Catalog, Operations, Money, Oversight, Administration) + topbar with scope indicator ("Viewing customers of ...", super admin badge). Mobile: drawer + condensed cards.

---

## 5. Rendering, caching and streaming strategy

| Route | Rendering | Cache | Suspense / streaming |
|---|---|---|---|
| `/` | Static shell + streamed dynamic bits | `use cache` featured machines, `cacheTag('machines')`, `cacheLife('hours')` | Header account chip in `<Suspense>` with static "Login" fallback |
| `/machines` | Static shell, dynamic results | `use cache` `listMachines(filters)` with `cacheTag('machines')` | Results + filter summary behind `<Suspense>`; filter bar can render statically |
| `/machines/[slug]` | `generateStaticParams` for published slugs | `use cache` `getMachine(slug)`, `cacheTag('machine:<slug>')`, `cacheLife('hours')` | Reviews/related machines streamed |
| Marketing content pages | Static | None needed | None |
| Legal pages | Static | None | None |
| `/login`, `/forgot-password`, `/reset-password`, `/verify-email` | Static shell + client form | None | `searchParams` reads behind `<Suspense>` |
| `/register` | Static shell + client form | None | `ref` param read behind `<Suspense>` |
| `/dashboard/*` | Dynamic, request-time | No server cache for user data | Layout guard + per-route `loading.tsx`; charts stream after summary cards |
| `/admin/*` | Dynamic, request-time | No server cache for user data | Layout guard + per-route `loading.tsx`; tables stream with skeleton rows |
| `/r/[code]`, `/auth/*` | Route handlers, dynamic | `Cache-Control: no-store` | n/a |

Implementation rules:

- Public cached reads use a cookie-less client (`lib/supabase/public.ts`, `@supabase/supabase-js` with anon key). Never call `cookies()` inside a `use cache` function.
- Session reads use `lib/auth/session.ts` with `'use cache: private'` + `cacheLife('minutes')`; `redirect()` inside the cached function is allowed (throws, not cached).
- Protected layouts must await the session before rendering children (that is the guard). Do not cache protected data with plain `use cache`.
- After admin catalog mutations: `revalidateTag('machines')`, `revalidateTag('machine:<slug>')`, `revalidatePath('/machines')`. Use `updateTag` where read-your-own-writes matters.
- Do not export `runtime` from any route. Do not add `dynamic = 'force-dynamic'`; request reads already make routes dynamic.

---

## 6. Server/client component boundaries

| Area | Server | Client |
|---|---|---|
| Marketing pages | page composition, metadata, catalog queries | mobile menu, FAQ accordion, calculator inputs, carousel |
| Auth | layout, metadata | forms with `useActionState`, password strength, OTP inputs |
| Customer dashboard | layout guard, all data queries, summaries | sidebar toggle, charts, filters, deposit/withdraw forms, copy buttons, notification read toggle |
| Admin dashboard | layout guard, permission checks, tables, aggregates | filter bars, drawers/dialogs, approval forms, machine form, role matrix toggles |
| Shared | formatting, status maps, empty/error states | dialogs, dropdowns, toasts, tabs (where URL state is not needed) |

Rules:

- `"use client"` only at leaf interactive components, never on a page or layout unless unavoidable.
- Never pass Supabase clients, service keys or raw JWTs to client components.
- Serialize dates as ISO strings; format on the server where possible for consistent SSR.
- Client components that need auth state receive a narrow `viewer` object (`id`, `name`, `role`, `adminName`) from the server.

---

## 7. Supabase integration

### 7.1 Clients

| File | Purpose | Key |
|---|---|---|
| `lib/supabase/client.ts` | Browser client for auth UI, realtime (optional), file uploads | anon |
| `lib/supabase/server.ts` | Server Components / Server Actions / route handlers, cookie-bound | anon + user JWT |
| `lib/supabase/public.ts` | Cookie-less client for cached public catalog reads | anon |
| `lib/supabase/admin.ts` | Service-role client, server-only (`import 'server-only'`) | service role |
| `lib/supabase/proxy.ts` | Session refresh helper used by `proxy.ts` | anon |

Cookie handling uses the `@supabase/ssr` `getAll`/`setAll` pattern. Server Components cannot set cookies; `proxy.ts` performs the refresh and writes the rotated cookies.

### 7.2 Session refresh (`proxy.ts`)

- Runs on all routes except `_next/static`, `_next/image`, favicon and static assets.
- Creates a server client bound to request/response cookies, calls `supabase.auth.getUser()` to validate/refresh.
- Redirects unauthenticated requests for `/dashboard/*` and `/admin/*` to `/login?next=<path>`.
- Redirects authenticated users away from `/login` and `/register` to their role home (role lookup happens in the layout, not proxy).
- Never queries business tables in proxy; keep it fast and CDN-friendly.
- `Cache-Control: no-store` on auth responses.

### 7.3 Data access layer (DAL)

`lib/auth/session.ts`:

- `getViewer()` - `'use cache: private'`, reads Supabase user, joins `profiles`, returns `{ id, email, fullName, role, status, adminId, adminName, avatarPath } | null`.
- `requireViewer()` - redirects to `/login` if null.
- `requireCustomer()` - viewer must be `role='customer'` and `status='active'`; staff redirected to `/admin`; suspended signed out with message.
- `requireStaff(permission?)` - viewer must be active staff; optional `has_permission` RPC check; unauthorized -> `forbidden()` or `/403`.
- `getAdminScope()` - `{ adminId, isSuperAdmin, adminName }` for scope badges and query hints.

`lib/data/*` modules return domain types, never raw Supabase rows:

- `machines.ts` - `listMachines(filters)`, `getMachineBySlug(slug)`, `getFeaturedMachines()`, `getMachineAvailability(id)`
- `contracts.ts` - `listCustomerContracts(customerId, filters)`, `getContract(id)`, `getContractPerformance(id)`, `listAdminContracts(filters)`
- `wallet.ts` - `getWallet(customerId)`, `listLedger(customerId, filters)`
- `deposits.ts` / `withdrawals.ts` - customer lists, admin queues, detail
- `transactions.ts` - merged ledger + pending requests
- `notifications.ts` - list, unread count
- `tickets.ts` - list, detail with messages, admin queue
- `customers.ts` (admin) - list with summary view, detail tabs
- `reports.ts` (admin) - financial series, totals, CSV rows
- `audit.ts` (admin) - audit list, filters
- `activity.ts` (admin) - activity list
- `settings.ts` - public settings, admin settings
- `dashboard.ts` - customer overview, admin overview

Every function takes an explicit scope argument where relevant (`customerId`, `adminId`) and still relies on RLS. UI never trusts the argument for authorization.

### 7.4 Server Actions

`lib/actions/*` with Zod schemas in `lib/validation/*`:

- `auth.ts` - register, login, logout, forgot, reset, verify OTP, resend OTP
- `profile.ts` - update profile, change password, notification preferences
- `contracts.ts` - purchase, cancel request
- `deposits.ts` - create deposit, upload proof
- `withdrawals.ts` - request withdrawal, cancel request
- `tickets.ts` - create ticket, reply, close
- `admin/machines.ts` - create/update/publish/retire, image upload
- `admin/deposits.ts` - review deposit
- `admin/withdrawals.ts` - review withdrawal
- `admin/customers.ts` - update, suspend, reassign, export
- `admin/notifications.ts` - send/broadcast
- `admin/settings.ts` - update settings
- `admin/users.ts` - invite admin, change role, suspend
- `admin/roles.ts` - toggle permission
- `admin/operations.ts` - run accrual, maintenance windows
- `contact.ts` - public contact form

Action contract: validate -> authorize (DAL) -> call RPC/table -> map Postgres error codes to field/form errors -> `revalidatePath`/`revalidateTag` -> return `{ ok, data?, error? }`. Never leak raw Postgres messages to the UI; map to human copy and log the raw error server-side.

### 7.5 Environment variables

`.env.local` (never committed):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
DEMO_MODE=true
```

Optional: `SUPABASE_DB_URL` (migrations/tests), `CRON_SECRET` (if a route-handler cron is used instead of pg_cron), `NEXT_PUBLIC_SUPPORT_EMAIL`.

`SUPABASE_SERVICE_ROLE_KEY` must never be prefixed `NEXT_PUBLIC_`, imported into a client component, or logged.

---

## 8. Authentication and authorization flows

### 8.1 Register (referral required)

1. User opens `/r/CODE` or `/register?ref=CODE`.
2. Server component reads `ref` behind Suspense, calls `validate_referral_code(ref)`.
3. Invalid/missing: page shows referral-required state with an input to enter a code; submit re-validates. No signup form until valid.
4. Valid: form shows "Registering under <Admin Name>" and fields (full name, email, password, confirm, terms + risk acceptance).
5. Server action re-validates the code, then `supabase.auth.signUp` with `options.data = { full_name, referral_code }` and `emailRedirectTo = <site>/auth/confirm?next=/dashboard`.
6. Supabase creates `auth.users`; `handle_new_user` validates the code again, creates `profiles` + `wallets`, increments `uses_count`.
7. User lands on `/verify-email`; enters the 6-digit OTP or clicks the email link.
8. `verifyOtp` / `/auth/confirm` activates the session; `profiles.status` becomes `active` on confirmation; redirect to `/dashboard`.

Failure copy: invalid code, code exhausted, email already registered (generic, with "sign in instead"), weak password, terms not accepted, rate limited.

### 8.2 Login

1. Email + password -> `signInWithPassword`.
2. On success, fetch profile via DAL. Suspended/closed -> sign out + "account unavailable, contact support".
3. Role redirect: customer -> `/dashboard`, staff -> `/admin`, super admin -> `/admin`.
4. Record `login_success` security event and `auth.login` activity.
5. On failure: generic "email or password is incorrect"; record `login_failed` with attempted email hash/ip; rate limit after N attempts.

### 8.3 Forgot / reset

- Forgot: always return "if an account exists, we sent a link" (no enumeration). `resetPasswordForEmail` with redirect to `/auth/callback?next=/reset-password`.
- Reset: requires a valid recovery session; `updateUser({ password })`; then `signOut({ scope: 'others' })`; success state links to login.
- Expired/invalid link -> clear error with "request a new link".

### 8.4 Verification and OTP

- 6-digit OTP input with paste support, auto-advance, resend cooldown (60s), attempt limit.
- `verifyOtp({ email, token, type: 'email' })`.
- Email link path uses `/auth/confirm?token_hash=...&type=email&next=...`.
- Already-verified users are redirected to their home.

### 8.5 Authorization matrix (route level)

| Area | Requirement |
|---|---|
| Marketing/legal | Public |
| Auth pages | Public; authenticated users redirected to role home |
| `/dashboard/*` | `role='customer'`, `status='active'` |
| `/admin/*` | active staff role + page permission |
| `/admin/users`, `/admin/roles`, `/admin/settings`, `/admin/security` | super admin only (or explicit permission) |
| Server actions | Re-check viewer + permission; never trust hidden form fields |

### 8.6 Session and security rules

- Use `getUser()` for trust; never rely on `getSession()` alone in server code.
- Proxy refreshes cookies; server actions return updated cookies through the `@supabase/ssr` client.
- Auth forms are rate limited (see B-08). Generic error copy for enumeration-sensitive flows.
- Passwords: minimum 10 chars, zxcvbn-style strength hint, no maximum below 72 bytes.
- Sign out clears the session and redirects to `/`.
- No impersonation feature in MVP.

---

## 9. Referral and enrollment model (app layer)

- Every staff admin gets at least one active code on creation. The admin overview shows the code and a copyable `/r/<CODE>` link, plus QR (optional).
- Codes are uppercase 4-16 chars. Admin can create additional codes (campaign labels) if `referrals.manage_own`.
- The customer's `admin_id` is fixed at signup. Only super admin can reassign, via `reassign_customer()`, with audit + reason.
- Admin UI scope badge: "Viewing 12 customers enrolled under you" or "Super admin - all customers".
- Admin customer list queries always include the RLS-derived scope; the UI additionally filters by `admin_id` for clarity and index usage.
- Admin cannot create customers directly. Customers self-register with the admin's code.
- If an admin is suspended, their customers remain visible to super admin and can be reassigned; the suspended admin loses access immediately.
- Referral analytics (clicks vs signups) is out of scope for MVP; `uses_count` is the only counter.

---

## 10. RBAC permissions matrix

Permission keys are seeded in `permissions` and mapped in `role_permissions`. `has_permission()` is the single check used by RLS and server actions. `super_admin` implicitly passes every check.

Role enum values in the database are the short names `support`, `compliance`, `analyst` (matching the in-progress `lib/types.ts`). The brief's titles (Customer Support, Compliance Officer, Read-only Analyst) are display labels. Domain-type reconciliation against `lib/types.ts` is task P1-16 and is specified in `docs/ARCHITECTURE.md` section 20.

Legend: Y = granted, - = not granted.

| Permission | Super | Finance | Operations | Support | Compliance | Analyst |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| `dashboard.view` | Y | Y | Y | Y | Y | Y |
| `customers.read` | Y | Y | Y | Y | Y | Y |
| `customers.update` | Y | - | - | Y | Y | - |
| `customers.suspend` | Y | - | - | - | Y | - |
| `customers.change_role` | Y | - | - | - | - | - |
| `customers.reassign` | Y | - | - | - | - | - |
| `customers.export` | Y | - | - | - | Y | - |
| `machines.read` | Y | Y | Y | Y | Y | Y |
| `machines.write` | Y | - | Y | - | - | - |
| `machines.publish` | Y | - | Y | - | - | - |
| `machines.delete` | Y | - | - | - | - | - |
| `contracts.read` | Y | Y | Y | Y | Y | Y |
| `contracts.cancel` | Y | - | Y | - | - | - |
| `contracts.adjust` | Y | - | - | - | - | - |
| `operations.read` | Y | - | Y | - | - | - |
| `operations.manage` | Y | - | Y | - | - | - |
| `operations.accrue` | Y | - | Y | - | - | - |
| `deposits.read` | Y | Y | Y | Y | Y | Y |
| `deposits.approve` | Y | Y | - | - | - | - |
| `deposits.reject` | Y | Y | - | - | - | - |
| `withdrawals.read` | Y | Y | Y | Y | Y | Y |
| `withdrawals.approve` | Y | Y | - | - | - | - |
| `withdrawals.reject` | Y | Y | - | - | - | - |
| `withdrawals.mark_paid` | Y | Y | - | - | - | - |
| `finance.read` | Y | Y | - | - | Y | Y |
| `finance.export` | Y | Y | - | - | Y | - |
| `reports.read` | Y | Y | Y | - | Y | Y |
| `activity.read` | Y | Y | Y | Y | Y | Y |
| `audit.read` | Y | Y | Y | Y | Y | Y |
| `notifications.read` | Y | Y | Y | Y | Y | Y |
| `notifications.send` | Y | Y | Y | Y | - | - |
| `tickets.read` | Y | Y | Y | Y | Y | Y |
| `tickets.reply` | Y | - | - | Y | - | - |
| `tickets.assign` | Y | - | - | Y | - | - |
| `tickets.close` | Y | - | - | Y | - | - |
| `admins.read` | Y | - | - | - | - | - |
| `admins.invite` | Y | - | - | - | - | - |
| `admins.update` | Y | - | - | - | - | - |
| `admins.remove` | Y | - | - | - | - | - |
| `roles.read` | Y | - | - | - | Y | Y |
| `roles.manage` | Y | - | - | - | - | - |
| `settings.read` | Y | Y | Y | Y | Y | Y |
| `settings.write` | Y | - | - | - | - | - |
| `security.read` | Y | - | - | - | Y | - |
| `security.manage` | Y | - | - | - | - | - |
| `referrals.manage_own` | Y | Y | Y | Y | Y | - |

Enforcement notes:

- RLS `audit_logs` restricts non-super, non-compliance staff to their own audit rows even though they hold `audit.read`.
- `analyst` (Read-only Analyst) has read permissions only; no server action may mutate under this role.
- `finance_admin` can approve money but cannot change roles, settings, machines or customer enrollment.
- `operations_admin` can manage machines/contracts/operations but cannot approve money.
- `support` (Customer Support) can update customer contact details, reply to tickets, and send notifications; cannot touch money or roles.
- `compliance` (Compliance Officer) can suspend customers, export data, read audit/security, but cannot approve payouts.
- Permission changes are audited (`role_change`) and require super admin.

---

## 11. Component library inventory

All components live under `components/`. Variants use `class-variance-authority`; class merging uses `cn()` from the existing `lib/utils.ts` (`clsx` + `tailwind-merge`). Money, date, hashrate and percent formatters also live in `lib/utils.ts` today and are extended there rather than duplicated. Every interactive component has a visible focus ring, a disabled state and an accessible name.

### 11.1 UI primitives (`components/ui/`)

| Component | Purpose / notes |
|---|---|
| `button.tsx` | variants: primary (navy), gold, outline, ghost, danger; sizes sm/md/lg/icon; loading state with spinner; min 44px touch target on mobile |
| `icon-button.tsx` | square icon action with tooltip + `aria-label` |
| `input.tsx` | text/email/password/number; error + hint slots; tabular numerals for numeric |
| `textarea.tsx` | auto-resize optional, character count |
| `label.tsx` | required marker, htmlFor wiring |
| `field.tsx` | label + control + hint + error wrapper, `aria-describedby` |
| `select.tsx` | Radix select, keyboard nav, portal |
| `combobox.tsx` | searchable select for customers/machines |
| `checkbox.tsx` | Radix, indeterminate state |
| `switch.tsx` | settings toggles |
| `radio-group.tsx` | deposit/withdraw method choice |
| `segmented-control.tsx` | range filters (7d/30d/90d) |
| `slider.tsx` | hashrate/duration selector |
| `card.tsx` | surface, padding, header/footer slots |
| `glass-panel.tsx` | dark/light glass variants with fallback |
| `stat-card.tsx` | KPI + delta + sparkline slot |
| `badge.tsx` | neutral/brand tones |
| `status-badge.tsx` | maps domain status -> tone + icon + label |
| `avatar.tsx` | initials fallback, image sizes |
| `separator.tsx` | hairline |
| `skeleton.tsx` | shimmer-free pulse, layout-matched |
| `spinner.tsx` | inline loading |
| `progress.tsx` | contract duration/uptime |
| `alert.tsx` | info/success/warning/danger with icon |
| `empty-state.tsx` | icon + title + body + action |
| `error-state.tsx` | retry action + support link |
| `dialog.tsx` | Radix dialog, focus trap, mobile full-width |
| `sheet.tsx` | side/bottom drawer (mobile nav, filters) |
| `drawer.tsx` | admin approval drawer (desktop right panel) |
| `dropdown-menu.tsx` | row actions |
| `tooltip.tsx` | icon explanations, projected values |
| `popover.tsx` | date range, filters |
| `tabs.tsx` | customer detail tabs, contract tabs |
| `accordion.tsx` | FAQ, legal sections |
| `breadcrumb.tsx` | dashboard/admin navigation |
| `pagination.tsx` | URL-driven, page size |
| `table.tsx` | semantic table primitives, sticky header option |
| `data-table.tsx` | column config, empty/loading slots, responsive card mode |
| `filter-bar.tsx` | search + filters + reset, URL state |
| `search-input.tsx` | debounced, clear button |
| `date-range-picker.tsx` | presets + custom, timezone-safe |
| `file-dropzone.tsx` | proof/attachment upload, type + size validation |
| `copy-button.tsx` | wallet address / referral link, copied state |
| `qr-code.tsx` | deposit address / referral link (optional) |
| `stepper.tsx` | checkout and deposit instructions |
| `timeline.tsx` | audit/activity/contract events |
| `toast.tsx` | sonner wrapper, brand styling |
| `page-header.tsx` | title, description, actions |
| `section.tsx` | marketing section rhythm |
| `prose.tsx` | legal/marketing long-form typography |
| `scroll-area.tsx` | sidebar/notification lists |
| `command-menu.tsx` | optional admin quick nav (deferred) |

### 11.2 Charts (`components/charts/`)

| Component | Purpose |
|---|---|
| `chart-card.tsx` | title + legend + timeframe + empty/error state |
| `area-chart.tsx` | earnings, revenue trend |
| `bar-chart.tsx` | daily output, deposits vs withdrawals |
| `line-chart.tsx` | hashrate/uptime, projected vs actual |
| `donut-chart.tsx` | portfolio by machine, status split |
| `sparkline.tsx` | stat-card trend |
| `chart-tooltip.tsx` | formatted values, tabular numerals |
| `chart-theme.ts` | brand palette, grid/axis tokens |

Charts are client components; data is serialized from the server. Every chart has a text summary (`aria-label` + visually hidden table) so it is not color-only.

### 11.3 Marketing (`components/marketing/`)

`site-header.tsx`, `site-footer.tsx`, `mobile-nav.tsx`, `hero.tsx`, `trust-band.tsx`, `feature-grid.tsx`, `how-it-works-steps.tsx`, `machine-card.tsx`, `machine-grid.tsx`, `machine-specs.tsx`, `projection-note.tsx`, `risk-disclaimer.tsx`, `faq-accordion.tsx`, `contact-form.tsx`, `cta-band.tsx`, `legal-shell.tsx`, `logo.tsx`, `account-menu.tsx`.

### 11.4 Customer dashboard (`components/dashboard/`)

`dashboard-shell.tsx`, `sidebar-nav.tsx`, `bottom-nav.tsx`, `topbar.tsx`, `notification-bell.tsx`, `wallet-chip.tsx`, `overview-cards.tsx`, `contract-card.tsx`, `contract-progress.tsx`, `performance-summary.tsx`, `wallet-balance.tsx`, `deposit-form.tsx`, `deposit-instructions.tsx`, `withdraw-form.tsx`, `transaction-list.tsx`, `notification-list.tsx`, `profile-form.tsx`, `security-form.tsx`, `ticket-list.tsx`, `ticket-thread.tsx`, `checkout-summary.tsx`, `checkout-form.tsx`.

### 11.5 Admin dashboard (`components/admin/`)

`admin-shell.tsx`, `admin-sidebar.tsx`, `scope-indicator.tsx`, `admin-topbar.tsx`, `customer-table.tsx`, `customer-detail-tabs.tsx`, `customer-summary-panel.tsx`, `machine-form.tsx`, `machine-table.tsx`, `machine-image-manager.tsx`, `contract-table.tsx`, `operations-panel.tsx`, `maintenance-window-form.tsx`, `deposit-queue.tsx`, `deposit-review-drawer.tsx`, `withdrawal-queue.tsx`, `withdrawal-review-drawer.tsx`, `finance-filters.tsx`, `revenue-chart.tsx`, `audit-table.tsx`, `activity-table.tsx`, `notification-composer.tsx`, `ticket-queue.tsx`, `ticket-thread-admin.tsx`, `admin-user-table.tsx`, `invite-admin-dialog.tsx`, `role-matrix.tsx`, `settings-form.tsx`, `security-panel.tsx`, `export-button.tsx`.

### 11.6 Shared

`components/shared/page-state.tsx` (loading/empty/error switch), `components/shared/confirm-dialog.tsx`, `components/shared/data-list.tsx`, `components/shared/section-heading.tsx`, `components/shared/risk-inline-note.tsx`.

---

## 12. Design system specification

### 12.1 Tokens (`app/globals.css`, Tailwind v4 `@theme`)

```css
@theme {
  /* Brand */
  --color-navy-950: #091B2E;   /* Midnight */
  --color-navy-900: #102A46;   /* Deep Navy */
  --color-navy-700: #174B78;   /* Royal Blue */
  --color-gold-700: #8B683E;   /* Bronze */
  --color-gold-500: #B58A4A;   /* Luxury Gold */
  --color-gold-300: #D9B66F;   /* Champagne Gold */

  /* Neutrals */
  --color-canvas: #F5F7FA;
  --color-surface: #FFFFFF;
  --color-ink: #172334;
  --color-muted: #788596;
  --color-line: #E6EAF0;

  /* Semantic */
  --color-success: #16A36A;
  --color-warning: #E5A13B;
  --color-danger: #D94C4C;

  /* Type */
  --font-display: var(--font-manrope), ui-sans-serif, system-ui, sans-serif;
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;

  /* Shape */
  --radius-sm: 0.5rem;
  --radius-md: 0.875rem;
  --radius-lg: 1.25rem;
  --radius-xl: 1.75rem;
}
```

Semantic aliases (`--color-background`, `--color-foreground`, `--color-primary`, `--color-primary-foreground`, `--color-ring`, `--color-border`) map to the palette so components never hardcode hex values.

### 12.2 Liquid glass rules

- Three variants: `glass-subtle` (light surfaces, 8px blur), `glass` (default, 16px blur), `glass-strong` (hero/overlay, 20px blur).
- Glass is only used over a defined background: navy hero/panel, or a light canvas with a soft gradient. Never over busy photography without a scrim.
- Hairline border: `1px solid rgb(255 255 255 / .14)` on dark, `1px solid rgb(16 42 70 / .08)` on light. Inner top highlight for the "liquid" edge.
- Fallbacks: `@supports not (backdrop-filter: blur(1px))` -> opaque brand surface; `@media (prefers-reduced-transparency: reduce)` -> opaque; `prefers-reduced-motion` -> no animated blur/sheen.
- Maximum two glass layers on screen. Body text is never placed on a glass surface without a solid-enough tint (target >= 4.5:1).
- No glass on form inputs (readability), tables (density), or long legal copy.

### 12.3 Typography

| Role | Font | Size / line-height | Weight |
|---|---|---|---|
| Display / hero | Manrope | 48-60 / 1.05 | 700 |
| H1 | Manrope | 36-44 / 1.1 | 700 |
| H2 | Manrope | 28-32 / 1.2 | 700 |
| H3 | Manrope | 20-24 / 1.3 | 600 |
| Body | Inter | 15-16 / 1.6 | 400 |
| Body strong | Inter | 15-16 / 1.6 | 500 |
| Small / meta | Inter | 13 / 1.5 | 400-500 |
| Micro / label | Inter | 12 / 1.4 | 500, tracking .02em |
| Numeric | Inter tabular | inherits | 500-600 |

All monetary, hashrate, percentage and count displays use `font-variant-numeric: tabular-nums`. Align numeric table columns right.

### 12.4 Contrast and colour rules

- Body text `#172334` on `#F5F7FA`/`#FFFFFF`; secondary `#788596` only at 14px+ and never for critical values.
- Gold `#B58A4A` on white is below 4.5:1. Use Bronze `#8B683E` for small text on light; use Luxury/Champagne Gold for accents, icons, large display text and dark backgrounds only.
- Champagne Gold `#D9B66F` on Deep Navy is the preferred accent pairing.
- Success/warning/error are never the only signal: pair with icon + label.
- Focus ring: 2px `#174B78` offset 2px on light, 2px `#D9B66F` on dark.
- Every status badge uses a tinted background + dark text, not white text on mid-tone.

### 12.5 Spacing, radius, elevation

- 4px base scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96.
- Container: max 1280px, 24px mobile gutters, 40px desktop.
- Card radius 20px (`--radius-lg`), buttons 12px, pills 999px, inputs 12px.
- Elevation: level 0 flat, level 1 `0 1px 2px rgb(9 27 46 / .06)`, level 2 `0 16px 40px -24px rgb(9 27 46 / .25)`, glass edge as above.

### 12.6 Motion

- Durations: 150ms micro, 200ms standard, 250ms overlay. Easing `cubic-bezier(.2,.8,.2,1)`.
- No parallax, no autoplay video, no infinite decorative loops.
- `prefers-reduced-motion` disables transforms, sheen and count-up animations.
- Charts animate once on mount, 300ms maximum, disabled under reduced motion.

### 12.7 State design

Every data surface implements four states: `loading` (skeleton matching final layout), `empty` (explanation + primary action), `error` (what happened + retry + support), `success`. Tables show 5-8 skeleton rows. Cards show a shimmer-free pulse. Buttons show an inline spinner and keep width.

---

## 13. File layout

```text
minecore/
  app/
    layout.tsx                       # fonts, metadata base, providers, toaster
    globals.css                      # Tailwind import + @theme + glass utilities
    not-found.tsx
    error.tsx
    global-error.tsx
    forbidden.tsx                    # optional, Phase 1
    unauthorized.tsx                 # optional, Phase 1
    (marketing)/
      layout.tsx
      page.tsx
      machines/page.tsx
      machines/[slug]/page.tsx
      how-it-works/page.tsx
      about/page.tsx
      faq/page.tsx
      contact/page.tsx
      legal/layout.tsx
      legal/terms/page.tsx
      legal/privacy/page.tsx
      legal/mining-risk-disclosure/page.tsx
      loading.tsx
      error.tsx
    (auth)/
      layout.tsx
      login/page.tsx
      register/page.tsx
      forgot-password/page.tsx
      reset-password/page.tsx
      verify-email/page.tsx
    (customer)/
      dashboard/
        layout.tsx
        loading.tsx
        error.tsx
        page.tsx
        marketplace/page.tsx
        checkout/[machineId]/page.tsx
        contracts/page.tsx
        contracts/[id]/page.tsx
        performance/page.tsx
        wallet/page.tsx
        deposit/page.tsx
        withdraw/page.tsx
        transactions/page.tsx
        notifications/page.tsx
        settings/page.tsx
        support/page.tsx
        support/[id]/page.tsx
    (admin)/
      admin/
        layout.tsx
        loading.tsx
        error.tsx
        page.tsx
        customers/page.tsx
        customers/[id]/page.tsx
        machines/page.tsx
        machines/new/page.tsx
        machines/[id]/page.tsx
        contracts/page.tsx
        contracts/[id]/page.tsx
        operations/page.tsx
        deposits/page.tsx
        withdrawals/page.tsx
        reports/page.tsx
        activity/page.tsx
        audit/page.tsx
        notifications/page.tsx
        support/page.tsx
        support/[id]/page.tsx
        users/page.tsx
        roles/page.tsx
        settings/page.tsx
        security/page.tsx
    r/[code]/route.ts
    auth/callback/route.ts
    auth/confirm/route.ts
  components/
    ui/ ...
    charts/ ...
    marketing/ ...
    dashboard/ ...
    admin/ ...
    shared/ ...
  lib/
    types.ts                         # EXISTS (parallel builder) - reconcile in P1-16
    constants.ts                     # EXISTS - brand, coins, status maps; extend
    utils.ts                         # EXISTS - cn(), formatters; extend
    supabase/client.ts               # new (P3-01)
    supabase/server.ts
    supabase/public.ts
    supabase/admin.ts
    supabase/proxy.ts
    auth/session.ts                  # new (P3-06)
    auth/permissions.ts
    data/*.ts                        # new (P3-06, P4-02, P5-01)
    actions/*.ts                     # new (Phase 3-5)
    validation/*.ts                  # new (Phase 3-5)
    csv.ts                           # new (exports)
  types/
    database.ts                      # generated from Supabase (Phase 3)
  content/
    marketing.ts                     # copy, FAQ, how-it-works steps
    legal.ts                         # legal page copy + versions
    machines-demo.ts                 # fallback fixtures only
  supabase/
    config.toml
    migrations/
      20261220000100_extensions.sql
      ... (see ARCHITECTURE section 16)
    seed.sql
    tests/rls.sql
  scripts/
    seed-demo.mjs
    reset-demo.mjs
    generate-types.mjs
    check-env.mjs
  docs/
    BUILD_PLAN.md
    ARCHITECTURE.md
  ops/
    manifests/
      index.json
      phase-1-design-foundation.json
      ...
      assets.json
      qa-report.json
  public/
    brand/ (logo.svg, mark.svg, og-default.png)
    images/ (machine plates, facility imagery)
  proxy.ts
  next.config.ts
  package.json
  tsconfig.json
  eslint.config.mjs
  PROJECT_PROGRESS.md
  README.md
```

Naming: components `kebab-case.tsx`; hooks `use-*.ts`; server actions `*.ts` with `"use server"` at top; data modules named by domain. No barrel files that re-export Supabase clients.

---

## 14. Manifest plan

Every phase writes machine-readable metadata so another AI can verify what happened without reading the whole diff.

### 14.1 Files

| File | Written by | When |
|---|---|---|
| `ops/manifests/index.json` | builder | appended at each phase close |
| `ops/manifests/phase-<n>-<slug>.json` | phase owner | at phase close |
| `ops/manifests/assets.json` | photocraft-agent / builder | when generated imagery is added |
| `ops/manifests/qa-report.json` | qa-reviewer | Phase 7 |

### 14.2 Phase manifest schema

```json
{
  "schema_version": 1,
  "phase": 1,
  "slug": "design-foundation",
  "status": "COMPLETED",
  "owner_agent": "builder",
  "reviewed_by": "qa-reviewer",
  "started_at": "2026-12-20T10:00:00Z",
  "finished_at": "2026-12-20T14:30:00Z",
  "inputs": [
    { "path": "docs/BUILD_PLAN.md", "sha256": "<64 hex>" },
    { "path": "docs/ARCHITECTURE.md", "sha256": "<64 hex>" }
  ],
  "settings": {
    "next": "16.5.3",
    "react": "19.3.1",
    "tailwind": "4.3.3",
    "design_tokens_version": "1.0.0",
    "node": ">=20.9"
  },
  "outputs": [
    { "path": "app/globals.css", "bytes": 0, "sha256": "<64 hex>" }
  ],
  "checks": [
    {
      "name": "typecheck",
      "command": "npx tsc --noEmit",
      "result": "pass",
      "duration_ms": 0,
      "notes": ""
    }
  ],
  "blockers": [],
  "notes": ["Replaced scaffold Geist fonts with Manrope + Inter."]
}
```

Rules:

- `status` uses the same vocabulary as `PROJECT_PROGRESS.md`.
- Checksums are lowercase SHA-256 of the file bytes (`Get-FileHash -Algorithm SHA256` on Windows, `sha256sum` elsewhere).
- Never include secrets, tokens, env values or customer data in manifests.
- `index.json` is an array of `{ phase, slug, status, manifest, finished_at }` entries.
- `assets.json` records generated imagery: `{ path, source, prompt, model, dimensions, sha256, usage, created_at }`. Stock images record source URL + licence.
- A phase is not COMPLETED until its manifest exists and its checks pass.

---

## 15. Ordered task list and owner agents

Full per-task status lives in `PROJECT_PROGRESS.md`. This is the execution order and gate structure.

| Order | Phase | Tasks | Summary | Owner | Gate |
|---:|---|---|---|---|---|
| 0 | Pre-flight | P0-01..P0-05 | Audit scaffold, extract brief, write plan/architecture/progress docs | organizer | docs exist and reviewed |
| 1 | 1 | P1-01..P1-04 | Install deps, tokens, fonts, glass system | builder | `npm run dev` renders token page; contrast spot-check |
| 2 | 1 | P1-05..P1-09 | UI primitives, charts, status maps, formatters | builder | every primitive has states + keyboard path |
| 3 | 1 | P1-10..P1-16 | Shell scaffolding, icons, fixtures, a11y baseline, reconcile in-progress `lib/types.ts` against ARCHITECTURE section 20 | builder | shell renders at 360/768/1440; axe clean on primitives; no domain type conflicts left |
| 4 | 2 | P2-01..P2-04 | Content model, header, footer, Home | builder | Home passes copy/claims and responsive review |
| 5 | 2 | P2-05..P2-07 | Marketplace, machine details, How It Works | builder | filters/sort/URL state work; empty/error states |
| 6 | 2 | P2-08..P2-14 | About, FAQ, Contact, legal pages + layout | builder | legal placeholders marked; contact writes to DB |
| 7 | 2 | P2-15..P2-18 | SEO/OG, 404/error, public caching, responsive pass | builder | metadata/sitemap valid; cached reads revalidate |
| 8 | 3 | P3-01..P3-04 | Supabase clients, core migrations, referral trigger, RLS helpers | builder | migrations apply clean on local Supabase |
| 9 | 3 | P3-05..P3-06 | Proxy session refresh, DAL guards | builder | unauth redirects; session survives refresh |
| 10 | 3 | P3-07..P3-14 | Login, register, referral redirect, verify, forgot, reset, callbacks, role redirects | builder | full auth E2E on local Supabase |
| 11 | 3 | P3-15..P3-17 | Auth error/rate-limit states, bootstrap admin, auth QA | builder + qa-reviewer | invalid code rejected; suspended user blocked |
| 12 | 4 | P4-01..P4-02 | Customer shell, guard, customer DAL | builder | sidebar + bottom nav; guard works |
| 13 | 4 | P4-03..P4-05 | Overview, marketplace, checkout | builder | checkout debits wallet atomically; insufficient funds path |
| 14 | 4 | P4-06..P4-10 | Contracts, detail, performance, wallet, deposit | builder | accrual + deposit proof flow works |
| 15 | 4 | P4-11..P4-16 | Withdraw, transactions, notifications, settings, support | builder | withdrawal hold/reject restores balance |
| 16 | 4 | P4-17..P4-18 | States + responsive pass | builder | 4 states on every page; 360px no horizontal scroll |
| 17 | 5 | P5-01..P5-03 | Admin shell, RBAC guard, overview | builder | scope indicator correct for admin vs super admin |
| 18 | 5 | P5-04..P5-07 | Customers, detail tabs, machines CRUD, contracts | builder | admin A cannot see admin B customers |
| 19 | 5 | P5-08..P5-11 | Operations, deposits, withdrawals, reports | builder | approvals post ledger once; reports match ledger |
| 20 | 5 | P5-12..P5-15 | Activity, audit, notifications, support | builder | audit rows created for every admin mutation |
| 21 | 5 | P5-16..P5-21 | Admin users, roles, settings, security, audit coverage, states | builder | permission matrix enforced in UI + DB |
| 22 | 6 | P6-01..P6-08 | Responsive, tables-to-cards, touch, charts, motion, type, contrast, keyboard | builder | axe + manual keyboard pass |
| 23 | 6 | P6-09..P6-12 | Skeletons, empty/error, print, performance | builder | Lighthouse mobile >= 90 perf/a11y on marketing |
| 24 | 7 | P7-01..P7-05 | Typecheck, lint, build, route smoke, auth E2E | qa-reviewer | all pass; zero console errors |
| 25 | 7 | P7-06..P7-10 | RLS, isolation, audit, ledger, accrual tests | qa-reviewer | SQL suite green; reconciliation zero rows |
| 26 | 7 | P7-11..P7-15 | A11y, responsive visual, copy/claims, privacy, legal review flag | qa-reviewer + docs-agent | report with evidence |
| 27 | 7 | P7-16..P7-17 | Docs, manifests, handover | docs-agent + organizer | manifests complete; handover signed |

Parallelisation: P2 content pages can split across builders once P1 is done. P4 and P5 can run in parallel after P3 if two builders are available, but P5-02 (RBAC) must land before any admin page. P6 runs after P4 and P5.

Live state 2026-12-20: Phase 1 is partially in progress by a parallel builder (P1-01, P1-02, P1-04, P1-11, P1-12). P1-16 was added to reconcile the in-progress `lib/types.ts` with the canonical database model before Phase 3. Phase 1 has 16 tasks; the build total is 119 tasks.

---

## 16. QA checklist (tickable)

### Build and types

- [ ] `npx tsc --noEmit` passes with zero errors.
- [ ] `npm run lint` passes with zero errors (warnings triaged).
- [ ] `npm run build` succeeds with `cacheComponents` and `partialPrefetching` enabled.
- [ ] No route exports `runtime` or uses `force-dynamic`.
- [ ] No `cookies()`/`headers()`/`searchParams` read outside a Suspense boundary.
- [ ] No `NEXT_PUBLIC_` service-role key or secret in client bundles (`grep` the build output).

### Public site

- [ ] Home communicates the offer, hardware ownership, contract model and risk in the first two screens.
- [ ] Marketplace search, filters (algorithm, hashrate, price, availability), sort and reset work via URL.
- [ ] Machine detail shows specs, availability, projected output labelled estimated, minimums, risk note and a clear CTA.
- [ ] How It Works, About, FAQ, Contact render and are linked from header/footer.
- [ ] Contact form validates, stores a message and shows success/error.
- [ ] Terms, Privacy and Mining Risk Disclosure are reachable, versioned and visibly marked as pending legal review.
- [ ] 404 and error pages are branded and offer a way back.
- [ ] Metadata, canonical URLs, OG image, sitemap and robots are correct.

### Auth

- [ ] `/register` without a ref code refuses to show the signup form.
- [ ] Invalid, revoked, paused and exhausted codes show specific errors.
- [ ] Valid code shows the admin's name and registers the customer under that admin.
- [ ] Signup without a code is rejected by the database trigger even if the UI is bypassed.
- [ ] Email OTP and email link both verify and activate the account.
- [ ] Login redirects customer -> `/dashboard`, staff -> `/admin`, super admin -> `/admin`.
- [ ] Suspended/closed account cannot log in.
- [ ] Forgot password does not reveal whether an email exists.
- [ ] Reset password rejects expired/invalid links and invalidates other sessions.
- [ ] `/r/CODE` redirects to `/register?ref=CODE` with no cache.
- [ ] Auth forms are rate limited and show a friendly 429 state.
- [ ] Logout clears the session and protected routes redirect.

### Customer dashboard

- [ ] Overview shows wallet, active contracts, projected vs actual earnings, recent activity and quick actions.
- [ ] Marketplace reuses the public catalog with customer context and links to checkout.
- [ ] Checkout validates hashrate/duration minimums, shows a full cost breakdown, requires confirmation, debits wallet atomically and creates an active contract.
- [ ] Insufficient balance shows a clear path to deposit; no partial contract is created.
- [ ] Contracts list filters by status and shows progress, remaining days and accrued amount.
- [ ] Contract detail shows terms, accrual history, uptime, projected vs actual and risk note.
- [ ] Performance page charts daily output and uptime with an accessible text summary.
- [ ] Wallet shows available/pending/lifetime totals and a correct ledger.
- [ ] Deposit supports crypto (asset/network/address/tx hash/proof) and bank transfer (reference/proof); submission creates a pending deposit.
- [ ] Withdraw validates minimum, fee and destination, moves funds to pending, and blocks over-balance requests.
- [ ] Transactions merges ledger and pending requests with status badges and pagination.
- [ ] Notifications list, unread count and mark-read work; empty state is clear.
- [ ] Profile/settings update name, phone, country, timezone, avatar, marketing preference and password.
- [ ] Support creates a ticket, threads messages, shows status/priority and blocks empty replies.
- [ ] Every customer page has loading, empty and error states.
- [ ] Customer cannot see another customer's data by changing a URL id (404, not 403).

### Admin dashboard

- [ ] Overview shows scoped KPIs, pending queues and a 30-day chart.
- [ ] Scope indicator reads "your customers" for admins and "all customers" for super admin.
- [ ] Customer list search/filter/sort/pagination works; export respects scope.
- [ ] Customer detail tabs (overview, contracts, wallet, transactions, deposits, withdrawals, tickets, activity, notes) are scoped.
- [ ] Machine CRUD validates specs, price, capacity, minimums and image upload; publish/unpublish works.
- [ ] Machine edits revalidate public catalog pages.
- [ ] Contracts list filters by status/machine/customer; cancel requires reason and is audited.
- [ ] Operations shows accrual runs, uptime and maintenance windows; manual accrual is idempotent.
- [ ] Deposits queue supports under-review, confirm and reject with reason; confirm credits exactly once.
- [ ] Withdrawals queue supports approve, reject and mark-paid; reject restores available balance.
- [ ] Financial reports reconcile with ledger totals for the same range.
- [ ] Activity logs show customer events scoped to the admin.
- [ ] Audit trail shows actor, action, entity, before/after (redacted), IP and time; non-super staff see only their own actions unless compliance.
- [ ] Notifications can be sent to one customer or a scoped segment; delivery is recorded.
- [ ] Support queue supports assign, reply, internal note and close; internal notes are hidden from customers.
- [ ] Admin users: invite, change role, suspend; suspended admin loses access immediately.
- [ ] Roles matrix reflects the seeded permissions and only super admin can change them.
- [ ] System settings updates are validated, audited and reflected in public/deposit pages.
- [ ] Security page shows failed logins, rate-limit events and active staff sessions.
- [ ] Every admin mutation creates an audit row with the correct actor.
- [ ] Read-only analyst sees no mutation controls and all write actions fail server-side.
- [ ] Finance cannot change roles/settings/machines; operations cannot approve money; support cannot approve withdrawals.

### Data and security

- [ ] RLS suite proves customer A cannot read customer B's wallet, contracts, deposits, withdrawals, tickets or notifications.
- [ ] RLS suite proves admin A cannot read admin B's customers or their data.
- [ ] Super admin can read all scoped data.
- [ ] Customer cannot update wallet balances, ledger rows, contract status or own role/admin_id.
- [ ] Admin cannot update or delete audit logs or ledger entries.
- [ ] `audit_logs` and `ledger_entries` update/delete blocked at grant and trigger level.
- [ ] Views return scoped rows only (`security_invoker`).
- [ ] Storage: deposit proofs are not publicly readable; machine images are.
- [ ] Service role key absent from client bundle and logs.
- [ ] Auth trigger rejects signup without a valid referral code.

### Money integrity

- [ ] Ledger reconciliation returns zero mismatches after seed + E2E flows.
- [ ] Double deposit confirmation is rejected (no double credit).
- [ ] Withdrawal reject restores the exact amount once.
- [ ] Contract purchase debit equals contract total; cancellation refund (if enabled) is exact.
- [ ] Accrual re-run for the same period creates no duplicate rows or credits.
- [ ] Wallet balances never go negative; DB check constraints hold.

### Accessibility and responsive

- [ ] WCAG AA contrast for all text and essential UI; gold-on-white restricted to large/accents.
- [ ] All interactive elements reachable by keyboard; focus visible; no focus traps outside dialogs.
- [ ] Dialogs/drawers restore focus and close on Escape.
- [ ] Form errors announced (`aria-describedby`, `role="alert"` where appropriate).
- [ ] Charts have text summaries and are not color-only.
- [ ] Touch targets >= 44x44px on mobile.
- [ ] 360px, 390px, 768px, 1024px, 1440px layouts have no horizontal scroll or clipped content.
- [ ] Tables become cards on mobile with the same actions.
- [ ] Bottom nav respects safe-area insets.
- [ ] `prefers-reduced-motion` disables non-essential motion.
- [ ] Glass fallback works without `backdrop-filter`.
- [ ] All numbers use tabular numerals and right alignment in tables.

### Content and honesty

- [ ] No "guaranteed", "risk-free", "assured returns" or implied certainty anywhere.
- [ ] Every projection is labelled estimated/projected with a variance note.
- [ ] Risk disclosure appears on Home, machine details, checkout and contract detail, and is linked in the footer.
- [ ] Terms/Privacy/Risk pages marked "pending legal review" until counsel approves.
- [ ] No fake testimonials, statistics, partner logos or urgency.
- [ ] Demo data is clearly demo and removable; no real PII.
- [ ] Copy preserves the operator's terminology (mining power rental, contracts, admin referral).

### Documentation

- [ ] `PROJECT_PROGRESS.md` statuses match reality.
- [ ] `docs/BUILD_PLAN.md` and `docs/ARCHITECTURE.md` updated with any decisions made during build.
- [ ] Phase manifests exist with checksums and checks.
- [ ] README start-here section points to the progress file.
- [ ] Env vars documented in `.env.example`.
- [ ] Rebuild/seed instructions work from a clean clone.

---

## 17. Blockers and fallbacks

| ID | Blocker | Impact | Fallback / resolution |
|---|---|---|---|
| B-01 | No `.env.local` and no Supabase project URL/anon key | Cannot run auth, DB reads/writes, storage | Build schema + UI against local Supabase (`supabase start`, Docker) or typed fixtures; mark data pages NEEDS REVIEW until creds arrive. Never hardcode a project. |
| B-02 | No `SUPABASE_SERVICE_ROLE_KEY` | Admin invites, demo seeding, auth admin API, cron | Use local Supabase service key for dev; seed via `psql` for reference data; defer invite UI wiring. Key stays server-only. |
| B-03 | No Supabase CLI / Docker on the machine | Cannot apply migrations locally | Write migrations first; validate SQL syntax with a hosted dev project or `psql`; document `supabase db reset` as the gate. |
| B-04 | No custom SMTP | Verification/recovery emails hit Supabase rate limits | Dev: local Inbucket / Supabase test emails. Prod: configure Resend/SES before launch; keep OTP + link fallback. |
| B-05 | No logo, wordmark or brand asset files | Header/footer/OG visuals incomplete | Use a text wordmark in Manrope with a simple geometric mark; generate OG plate with PhotoCraft; swap when assets arrive. Do not invent a client logo. |
| B-06 | No licensed machine/facility photography | Marketplace looks generic | Use clearly illustrative renders/plates, labelled as illustrative; no fake manufacturer branding. PhotoCraft for abstract hardware plates. |
| B-07 | Legal copy not supplied | Terms/Privacy/Risk pages cannot be final | Ship structured placeholders with "pending legal review" banner and version/effective date fields; block launch until counsel signs off. |
| B-08 | No rate-limit store (Upstash/Redis) | Auth and contact endpoints can be spammed | In-memory per-instance limiter for dev; add Upstash Redis or Vercel KV before production. Document as launch blocker. |
| B-09 | No deposit wallet addresses / bank details | Deposit instructions cannot be real | Seed obvious `DEMO-*` placeholders; admin settings page must require real values before `demo_mode=false`. |
| B-10 | No deployment target decision | Unknown env/cron/domain constraints | Assume Vercel + Supabase; pg_cron for accrual; document self-host alternative. Confirm before Phase 7. |
| B-11 | Recharts peer compatibility with React 19 | Chart install/build risk | Verify at P1-09; fallback to hand-rolled SVG charts with the same API surface. |
| B-12 | Node version below 20.9 | Next 16 build failure | Verify `node -v`; document required version; use `.nvmrc`. |
| B-13 | No payment/on-chain integration | Deposits/withdrawals are manual | MVP explicitly manual review; no fake tx verification. State "manual verification" in UI. |
| B-14 | No analytics/error monitoring decision | No production visibility | Add Sentry/PostHog later; keep structured server logs in MVP. |
| B-15 | Parallel Phase 1 work is uncommitted and partially diverges from this plan (`lib/types.ts` multi-coin wallets, KYC fields, status names) | Merge conflicts and model drift if left unresolved | Preserve the files; P1-16 reconciles types against `ARCHITECTURE.md` section 20; no Supabase adapter is written until it lands. See ISS-17. |

---

## 18. Risks and mitigations

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Scope creep into KYC, live mining telemetry, payment automation | High | High | Out-of-scope list in section 1; any addition needs a decision entry and phase re-plan. |
| R-02 | RLS bug leaks one admin's customers to another | Medium | Critical | RLS test suite with real JWTs, two-admin fixture, `security_invoker` views, code review gate, no service role in client. |
| R-03 | `cacheComponents` Suspense errors slow the build | High | Medium | Follow section 5 patterns; use `loading.tsx`; keep session reads in guarded layouts; fix build errors as they appear, do not disable the flag. |
| R-04 | Ledger drift from direct balance edits | Medium | Critical | Revoke writes, single `post_ledger_entry` path, reconciliation query, idempotency keys, Phase 7 tests. |
| R-05 | Projected earnings read as promises | High | High (legal/reputational) | Copy rules, variance display, risk disclosures, claims review in P7-13. |
| R-06 | Accrual double-posting or missed periods | Medium | High | Unique `(contract_id, period_end)`, row locks, idempotent RPC, hourly cron, manual re-run test. |
| R-07 | Demo data mistaken for real customers | Medium | Medium | `is_demo` flags, `@demo.minecore.local` emails, `DEMO-*` references, reset script, visible demo badge in admin. |
| R-08 | Legal pages shipped as final without review | Medium | High | "Pending legal review" banner, P7-15 gate, launch checklist blocks publication. |
| R-09 | Email deliverability/OTP failures | Medium | High | Custom SMTP, resend cooldown, link fallback, monitoring of auth failures. |
| R-10 | Performance regression from charts/glass | Medium | Medium | Client-only charts, lazy load below the fold, limit blur layers, Lighthouse budget in P6-12. |
| R-11 | Audit trail gaps from direct table writes | Medium | High | Funnel privileged mutations through RPCs, audit triggers as backstop, P5-20 coverage test. |
| R-12 | Design drift between public, customer and admin | Medium | Medium | Shared tokens/primitives, shell review at each phase, P6 visual audit. |

---

## 19. Commands and scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Next dev server (Turbopack) |
| `npm run build` | Production build (must pass with cacheComponents) |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Typecheck (add as `npm run typecheck`) |
| `npx supabase start` | Local Supabase (requires Docker) |
| `npx supabase db reset` | Apply migrations + seed locally |
| `npx supabase gen types typescript --local > types/database.ts` | Regenerate DB types |
| `node scripts/seed-demo.mjs` | Seed demo data (service role, `DEMO_MODE=true`) |
| `node scripts/reset-demo.mjs` | Remove demo data |
| `psql "$SUPABASE_DB_URL" -f supabase/tests/rls.sql` | RLS assertions |
| `npx playwright test` | E2E auth/customer/admin flows (Phase 7) |
| `node scripts/check-env.mjs` | Fail fast on missing env vars |

Add these to `package.json` scripts during P1-01: `typecheck`, `db:reset`, `db:types`, `seed:demo`, `test:rls`, `test:e2e`.

---

## 20. Definition of done

A phase is COMPLETED only when:

1. Every task in the phase is COMPLETED or explicitly deferred with a decision entry.
2. `tsc`, lint and production build pass (from Phase 1 onward).
3. The phase manifest exists with outputs, checksums and check results.
4. Visual review at 360/768/1440 with screenshots or a contact sheet.
5. Accessibility spot-check (keyboard path + contrast) for new surfaces.
6. No new blocker without a documented fallback.
7. `PROJECT_PROGRESS.md` statuses and progress log updated in the same change.
8. No unrelated files modified; no commit/push unless the operator asks.

Project-level launch gate adds: RLS suite green, ledger reconciliation zero, auth E2E green, legal review complete, real deposit instructions configured, SMTP configured, rate limiting configured, and operator sign-off.

