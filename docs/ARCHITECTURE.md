# MineCore - Data Architecture

Status: **DESIGN COMPLETE / NOT IMPLEMENTED**
Owner: organizer (design), builder (implementation), qa-reviewer (RLS verification)
Last updated: 2026-12-20
Source of truth for schema: this file. `PROJECT_PROGRESS.md` tracks status. `docs/BUILD_PLAN.md` tracks app architecture.

This document is written so the SQL migrations can be produced directly from it. It defines tables, columns, types, constraints, indexes, enums, views, helper functions, RPC workflows, triggers, RLS policies, storage buckets and migration order.

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Schema | Application objects in `public`. Internal helpers in `app_private` (not exposed via PostgREST). Extensions in `extensions`. |
| Primary keys | `uuid` with `default gen_random_uuid()` except high-volume event tables, which use `bigint generated always as identity`. |
| Time | `timestamptz`, always UTC. Never `timestamp`. |
| Money | USD amounts as `numeric`. Ledger/wallet precision `numeric(18,6)`; invoiced amounts (deposits, withdrawals, contract totals) `numeric(18,2)`. Never `float`/`double`. |
| Percentages | Stored as ratios `numeric(6,4)` in `[0,1]` (e.g. `0.1000` = 10%). |
| Naming | snake_case tables/columns, plural table names, `_usd` suffix for USD amounts, `_at` for timestamps, `_id` for FKs. |
| Deletes | No hard delete for customers, contracts, deposits, withdrawals, ledger rows, audit rows. Use status columns. Machines use `retired`, not delete, once referenced. |
| Email | `extensions.citext` for case-insensitive uniqueness. |
| Auth source | `auth.users` is the identity source. `public.profiles` is the app profile, 1:1 with `auth.users.id`. |
| Authorization data | Only `raw_app_meta_data` (server-controlled) may carry staff role/account type. `raw_user_meta_data` is user-controlled and is used **only** for `referral_code` and display name. |
| Security definer | Every definer function: `set search_path = ''`, schema-qualified identifiers, `revoke all on function ... from public`, explicit grants. Owned by `postgres`. |
| RLS | Enabled on every table in `public`. No policy means deny (after grants are tightened). Service role bypasses RLS and is server-only. |

### Policy shorthand used in section 8

- `self(c)` = `app_private.can_access_customer(c)` (customer self, owning admin, or super admin)
- `manages(c)` = `app_private.manages_customer(c)` (owning admin or super admin, excludes the customer themself)
- `perm('x')` = `app_private.has_permission('x')`
- `super()` = `app_private.is_super_admin()`
- `staff()` = `app_private.is_staff()` (active staff role only)
- `own()` = `customer_id = (select auth.uid())`

---

## 2. Extensions and schemas

```sql
create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;
-- pg_cron: enable from the Supabase dashboard (Integrations > Cron) or migration if permitted.
create extension if not exists pg_cron;

create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;
grant usage on schema app_private to service_role;
```

`app_private` is not in the PostgREST exposed schemas, so its functions cannot be called over the API. Functions used inside RLS policies must be executable by `authenticated` even when they live in `app_private`; grant `execute` explicitly per function.

---

## 3. Enumerated types

```sql
create type public.app_role as enum (
  'customer',
  'super_admin',
  'finance_admin',
  'operations_admin',
  'support',          -- UI label: Customer Support
  'compliance',       -- UI label: Compliance Officer
  'analyst'           -- UI label: Read-only Analyst
);

create type public.user_status as enum (
  'pending_verification',
  'active',
  'restricted',
  'suspended',
  'closed'
);

create type public.referral_code_status as enum ('active', 'paused', 'revoked');

-- `active` means the machine is offered for rent. Availability is derived from
-- capacity: active and rented_ths < capacity_ths. "Fully rented" is a UI state.
create type public.machine_status as enum (
  'draft',
  'active',
  'inactive',
  'maintenance',
  'retired'
);

create type public.contract_status as enum (
  'pending',
  'active',
  'suspended',
  'completed',
  'cancelled',
  'expired'
);

create type public.deposit_status as enum (
  'pending',
  'processing',
  'confirmed',
  'failed',
  'rejected'
);

create type public.withdrawal_status as enum (
  'pending',
  'verification_required',
  'approved',
  'processing',
  'completed',
  'rejected',
  'cancelled'
);

create type public.payment_method as enum ('crypto', 'bank_transfer');

-- USD is the accounting currency of wallets (not a crypto asset).
create type public.crypto_asset as enum (
  'BTC', 'ETH', 'USDT', 'USDC', 'LTC', 'DOGE', 'KAS', 'ETC', 'BNB'
);

create type public.ledger_bucket as enum ('available', 'pending');

create type public.ledger_entry_type as enum (
  'deposit',
  'withdrawal',
  'withdrawal_reversal',
  'contract_purchase',
  'contract_refund',
  'mining_earning',
  'fee',
  'adjustment',
  'bonus'
);

create type public.ticket_status as enum (
  'open',
  'awaiting_customer',
  'awaiting_staff',
  'resolved',
  'closed'
);

create type public.ticket_priority as enum ('low', 'medium', 'high', 'urgent');

create type public.notification_type as enum (
  'system',
  'contract',
  'deposit',
  'withdrawal',
  'security',
  'support',
  'mining',
  'announcement'
);

create type public.invite_status as enum ('pending', 'accepted', 'revoked', 'expired');

create type public.audit_action as enum (
  'create',
  'update',
  'delete',
  'approve',
  'reject',
  'login',
  'logout',
  'export',
  'role_change',
  'settings_change',
  'status_change',
  'reassign'
);

create type public.security_event_type as enum (
  'login_success',
  'login_failed',
  'password_reset_requested',
  'password_reset_completed',
  'otp_failed',
  'rate_limited',
  'session_revoked',
  'suspicious_activity'
);
```

`analyst` and the other staff roles are all "staff" for RLS purposes; granular capability comes from `role_permissions` (section 9).

---

## 4. Entity map

```
auth.users 1---1 profiles
profiles (admin) 1---N referral_codes
profiles (admin) 1---N profiles (customer)          [admin_id]
profiles (admin) 1---N admin_invites
profiles (customer) 1---1 wallets
wallets 1---N ledger_entries
profiles (customer) 1---N mining_contracts
mining_machines 1---N mining_contracts
mining_machines 1---N maintenance_windows
mining_contracts 1---N mining_accruals
mining_contracts 1---N ledger_entries               [reference_type='contract']
profiles (customer) 1---N deposits
profiles (customer) 1---N withdrawals
profiles (customer) 1---N payout_methods
profiles (customer) 1---N notifications
profiles (customer) 1---N support_tickets 1---N ticket_messages
profiles (staff) 1---N audit_logs                   [actor_id]
profiles 1---N activity_events
profiles 1---N security_events
app_role N---N permissions                          [role_permissions]
```

`admin_id` is denormalized onto every customer-scoped business table. It is set at insert from `profiles.admin_id` by trigger and is the column RLS filters on. It is immutable except through `reassign_customer()`.

---

## 5. Tables

### 5.1 `public.profiles`

```sql
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email extensions.citext not null,
  full_name text not null default '',
  phone text,
  country text,
  avatar_path text,
  role public.app_role not null default 'customer',
  status public.user_status not null default 'pending_verification',
  admin_id uuid references public.profiles (id) on delete restrict,
  referral_code_used text,
  timezone text not null default 'UTC',
  marketing_opt_in boolean not null default false,
  is_demo boolean not null default false,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_key unique (email),
  constraint profiles_admin_required check (
    (role = 'customer' and admin_id is not null)
    or (role <> 'customer' and admin_id is null)
  ),
  constraint profiles_no_self_admin check (admin_id is null or admin_id <> id),
  constraint profiles_email_shape check (position('@' in email::text) > 1)
);

create index profiles_admin_id_idx on public.profiles (admin_id) where admin_id is not null;
create index profiles_role_status_idx on public.profiles (role, status);
create index profiles_created_at_idx on public.profiles (created_at desc);
create index profiles_name_trgm_idx on public.profiles using gin (full_name extensions.gin_trgm_ops);
```

- `profiles_name_trgm_idx` requires `create extension pg_trgm with schema extensions;` - add it to section 2.
- `role = 'customer'` **must** have `admin_id`. Staff/super admin must have `admin_id is null`.
- Deleting an auth user cascades the profile, but financial FKs use `on delete restrict`, so users with history cannot be deleted. Suspend/close instead.

### 5.2 `public.referral_codes`

```sql
create table public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  code text not null,
  label text,
  status public.referral_code_status not null default 'active',
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint referral_codes_code_key unique (code),
  constraint referral_codes_code_format check (code = upper(code) and code ~ '^[A-Z0-9]{4,16}$'),
  constraint referral_codes_uses_within_max check (max_uses is null or uses_count <= max_uses)
);

create index referral_codes_admin_idx on public.referral_codes (admin_id, status);
```

- Codes are uppercase alphanumeric, 4-16 chars, generated server-side (6 chars, ambiguous characters `0/O/1/I` excluded).
- One admin may own several codes (campaign tracking, rotation). `uses_count` increments inside `handle_new_user()` under a row lock.

### 5.3 `public.admin_invites`

```sql
create table public.admin_invites (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null,
  role public.app_role not null,
  invited_by uuid not null references public.profiles (id) on delete restrict,
  status public.invite_status not null default 'pending',
  token_hash text not null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint admin_invites_staff_role check (role <> 'customer'),
  constraint admin_invites_expiry check (expires_at > created_at)
);

create unique index admin_invites_pending_email_idx
  on public.admin_invites (email) where status = 'pending';
```

- Created only by `super_admin`. The actual invite email is sent with the Supabase admin API using the service role; `token_hash` stores a hash of the app-side invite token, never the token itself.
- Invited user's `raw_app_meta_data` is set server-side to `{"account_type":"staff","role":"<role>"}`. `handle_new_user()` reads **only** `raw_app_meta_data` for staff.

### 5.4 `public.mining_machines`

```sql
create table public.mining_machines (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  manufacturer text not null,
  model text not null,
  algorithm text not null default 'SHA-256',
  capacity_ths numeric(12,2) not null check (capacity_ths > 0),
  rented_ths numeric(12,2) not null default 0 check (rented_ths >= 0),
  power_watts integer not null check (power_watts > 0),
  efficiency_j_per_th numeric(8,2) generated always as
    (round(power_watts::numeric / capacity_ths, 2)) stored,
  unit_price_usd_per_ths_day numeric(12,4) not null check (unit_price_usd_per_ths_day > 0),
  minimum_rental_ths numeric(12,2) not null default 1 check (minimum_rental_ths > 0),
  minimum_duration_days integer not null default 30 check (minimum_duration_days > 0),
  projected_daily_output_usd_per_ths numeric(12,6) not null default 0
    check (projected_daily_output_usd_per_ths >= 0),
  facility_name text,
  facility_country text,
  uptime_percent numeric(5,2) not null default 100
    check (uptime_percent >= 0 and uptime_percent <= 100),
  description text,
  specs jsonb not null default '{}'::jsonb,
  image_path text,
  gallery jsonb not null default '[]'::jsonb,
  status public.machine_status not null default 'draft',
  featured boolean not null default false,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mining_machines_slug_key unique (slug),
  constraint mining_machines_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint mining_machines_rented_within_capacity check (rented_ths <= capacity_ths),
  constraint mining_machines_min_rental check (minimum_rental_ths <= capacity_ths)
);

create index mining_machines_status_idx on public.mining_machines (status, featured desc, sort_order);
create index mining_machines_price_idx on public.mining_machines (unit_price_usd_per_ths_day);
create index mining_machines_capacity_idx on public.mining_machines (capacity_ths desc);
create index mining_machines_specs_idx on public.mining_machines using gin (specs);
```

- `projected_daily_output_usd_per_ths` is an illustrative projection entered by operations. The UI must label it "projected / not guaranteed" everywhere.
- `rented_ths` is maintained only by `purchase_contract()` and `complete_contract()`; never edited directly.
- `image_path` / `gallery` entries are storage object paths in the `machine-images` bucket.
- Availability is **derived**: a machine is rentable when `status = 'active' and rented_ths < capacity_ths`. "Available" / "Fully rented" are UI labels computed from `capacity_ths - rented_ths`; `fully_rented` is not a stored status.
- `inactive` is an admin-paused listing; `maintenance` means temporarily not rentable; `retired` preserves history for existing contracts; `draft` is not public.

### 5.5 `public.maintenance_windows`

```sql
create table public.maintenance_windows (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.mining_machines (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null,
  affects_accrual boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint maintenance_windows_range check (ends_at > starts_at)
);

create index maintenance_windows_machine_range_idx
  on public.maintenance_windows (machine_id, starts_at, ends_at);
```

Used by `accrue_contract()` to reduce the uptime ratio for the elapsed period.

### 5.6 `public.wallets`

```sql
create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.profiles (id) on delete cascade,
  available_balance_usd numeric(18,6) not null default 0 check (available_balance_usd >= 0),
  pending_balance_usd numeric(18,6) not null default 0 check (pending_balance_usd >= 0),
  lifetime_deposits_usd numeric(18,6) not null default 0 check (lifetime_deposits_usd >= 0),
  lifetime_earnings_usd numeric(18,6) not null default 0 check (lifetime_earnings_usd >= 0),
  currency text not null default 'USD',
  updated_at timestamptz not null default now()
);
```

`available_balance_usd` is spendable. `pending_balance_usd` is money in flight (withdrawal requests awaiting payout). Balances are **derived state** maintained exclusively by `post_ledger_entry()` / `post_ledger_transfer()`; direct writes are revoked.

### 5.7 `public.ledger_entries` (append-only)

```sql
create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  entry_group uuid not null default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  bucket public.ledger_bucket not null,
  amount_usd numeric(18,6) not null check (amount_usd <> 0),
  balance_after_usd numeric(18,6) not null check (balance_after_usd >= 0),
  entry_type public.ledger_entry_type not null,
  reference_type text,
  reference_id uuid,
  description text not null default '',
  idempotency_key text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint ledger_entries_idempotency_key unique (idempotency_key)
);

create index ledger_entries_customer_idx
  on public.ledger_entries (customer_id, created_at desc);
create index ledger_entries_admin_idx on public.ledger_entries (admin_id, created_at desc);
create index ledger_entries_reference_idx on public.ledger_entries (reference_type, reference_id);
create index ledger_entries_group_idx on public.ledger_entries (entry_group);
```

Invariants (enforced by functions and verified in Phase 7):

1. `amount_usd > 0` is a credit, `< 0` is a debit.
2. `balance_after_usd` must equal the previous `balance_after_usd` for that `(wallet_id, bucket)` plus `amount_usd`.
3. `wallets.available_balance_usd = sum(amount_usd) where bucket='available'`; same for `pending`.
4. No row is ever updated or deleted. Corrections are new `adjustment` entries.
5. Every money-moving RPC writes at least one ledger row and one audit/activity row.

### 5.8 `public.mining_contracts`

```sql
create table public.mining_contracts (
  id uuid primary key default gen_random_uuid(),
  contract_number text not null unique,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  machine_id uuid not null references public.mining_machines (id) on delete restrict,
  hashrate_ths numeric(12,2) not null check (hashrate_ths > 0),
  duration_days integer not null check (duration_days > 0),
  unit_price_usd_per_ths_day numeric(12,4) not null check (unit_price_usd_per_ths_day > 0),
  total_price_usd numeric(18,2) not null check (total_price_usd > 0),
  fee_rate numeric(6,4) not null default 0.1000 check (fee_rate >= 0 and fee_rate <= 1),
  projected_daily_output_usd_per_ths numeric(12,6) not null default 0
    check (projected_daily_output_usd_per_ths >= 0),
  estimated_daily_output_usd numeric(18,6) not null default 0
    check (estimated_daily_output_usd >= 0),
  status public.contract_status not null default 'pending',
  start_at timestamptz,
  end_at timestamptz,
  last_accrued_at timestamptz,
  accrued_total_usd numeric(18,6) not null default 0 check (accrued_total_usd >= 0),
  auto_renew boolean not null default false,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mining_contracts_window check (
    start_at is null or end_at is null or end_at > start_at
  ),
  constraint mining_contracts_accrual_bounds check (
    last_accrued_at is null or start_at is null or last_accrued_at >= start_at
  )
);

create index mining_contracts_customer_idx on public.mining_contracts (customer_id, created_at desc);
create index mining_contracts_admin_status_idx on public.mining_contracts (admin_id, status);
create index mining_contracts_machine_idx on public.mining_contracts (machine_id, status);
create index mining_contracts_end_at_idx on public.mining_contracts (end_at) where status = 'active';
```

- `projected_daily_output_usd_per_ths` is snapshotted from the machine at purchase so later catalog edits do not rewrite history.
- `estimated_daily_output_usd = hashrate_ths * projected_daily_output_usd_per_ths`, also snapshotted.
- `contract_number` format `MC-YYYY-######`, generated by `next_contract_number()` from a sequence.

### 5.9 `public.mining_accruals`

```sql
create table public.mining_accruals (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.mining_contracts (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  period_start timestamptz not null,
  period_end timestamptz not null,
  hashrate_ths numeric(12,2) not null check (hashrate_ths > 0),
  uptime_ratio numeric(6,4) not null default 1
    check (uptime_ratio >= 0 and uptime_ratio <= 1),
  gross_output_usd numeric(18,6) not null check (gross_output_usd >= 0),
  fee_usd numeric(18,6) not null default 0 check (fee_usd >= 0),
  net_output_usd numeric(18,6) not null check (net_output_usd >= 0),
  ledger_entry_id uuid references public.ledger_entries (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint mining_accruals_period check (period_end > period_start),
  constraint mining_accruals_contract_period_key unique (contract_id, period_end)
);

create index mining_accruals_customer_idx
  on public.mining_accruals (customer_id, period_end desc);
create index mining_accruals_admin_idx on public.mining_accruals (admin_id, period_end desc);
```

The unique `(contract_id, period_end)` is the idempotency guard for the hourly accrual job.

### 5.10 `public.deposits`

```sql
create table public.deposits (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  method public.payment_method not null,
  asset public.crypto_asset,
  network text,
  amount_usd numeric(18,2) not null check (amount_usd > 0),
  amount_crypto numeric(24,8) check (amount_crypto is null or amount_crypto > 0),
  bank_name text,
  bank_account_name text,
  bank_reference text,
  tx_hash text,
  proof_path text,
  status public.deposit_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deposits_crypto_asset check (method <> 'crypto' or asset is not null),
  constraint deposits_rejection_reason check (
    status <> 'rejected' or rejection_reason is not null
  )
);

create index deposits_customer_idx on public.deposits (customer_id, created_at desc);
create index deposits_admin_status_idx on public.deposits (admin_id, status, created_at);
```

- `reference` format `DEP-YYYYMMDD-XXXX`.
- `proof_path` points to `deposit-proofs/<customer_id>/<uuid>.<ext>`.
- Confirmation credits the wallet through `review_deposit()`; there is no direct balance edit.

### 5.11 `public.withdrawals`

```sql
create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  method public.payment_method not null,
  asset public.crypto_asset,
  network text,
  destination_address text,
  bank_name text,
  bank_account_name text,
  bank_account_number text,
  amount_usd numeric(18,2) not null check (amount_usd > 0),
  fee_usd numeric(18,2) not null default 0 check (fee_usd >= 0),
  net_amount_usd numeric(18,2) generated always as (amount_usd - fee_usd) stored,
  status public.withdrawal_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  paid_at timestamptz,
  tx_hash text,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint withdrawals_fee check (fee_usd < amount_usd),
  constraint withdrawals_destination check (
    (method = 'crypto' and asset is not null and destination_address is not null)
    or (method = 'bank_transfer' and bank_account_number is not null)
  ),
  constraint withdrawals_rejection_reason check (
    status <> 'rejected' or rejection_reason is not null
  )
);

create index withdrawals_customer_idx on public.withdrawals (customer_id, created_at desc);
create index withdrawals_admin_status_idx on public.withdrawals (admin_id, status, created_at);
```

State machine: `pending -> verification_required <-> processing -> approved -> processing -> completed`, or `pending/processing -> rejected`, or `pending -> cancelled` by the customer before review. `verification_required` is used when compliance or finance needs extra checks before approval. Money is moved `available -> pending` at request time, and `pending` is debited when the status becomes `completed`; rejection/cancellation moves it back.

Deposit review state: `pending -> processing -> confirmed`, or `pending/processing -> rejected` (reason required) or `failed` (proof invalid / transfer not found). A rejected or failed deposit is never credited automatically; the customer submits a new request.

### 5.12 `public.payout_methods`

```sql
create table public.payout_methods (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  method public.payment_method not null,
  label text not null default '',
  asset public.crypto_asset,
  network text,
  address text,
  bank_name text,
  bank_account_name text,
  bank_account_number text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payout_methods_shape check (
    (method = 'crypto' and asset is not null and address is not null)
    or (method = 'bank_transfer' and bank_account_number is not null)
  )
);

create unique index payout_methods_one_default_idx
  on public.payout_methods (customer_id) where is_default;
create index payout_methods_customer_idx on public.payout_methods (customer_id);
```

### 5.13 `public.notifications`

```sql
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  type public.notification_type not null default 'system',
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index notifications_customer_idx
  on public.notifications (customer_id, created_at desc);
create index notifications_customer_unread_idx
  on public.notifications (customer_id, created_at desc) where read_at is null;
create index notifications_admin_idx
  on public.notifications (admin_id, created_at desc);
```

### 5.14 `public.support_tickets`

```sql
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete restrict,
  subject text not null check (char_length(subject) between 3 and 160),
  category text not null default 'general',
  priority public.ticket_priority not null default 'medium',
  status public.ticket_status not null default 'open',
  assigned_to uuid references public.profiles (id) on delete set null,
  last_message_at timestamptz not null default now(),
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index support_tickets_customer_idx on public.support_tickets (customer_id, updated_at desc);
create index support_tickets_admin_status_idx on public.support_tickets (admin_id, status, updated_at desc);
create index support_tickets_assigned_idx on public.support_tickets (assigned_to) where assigned_to is not null;
```

`ticket_number` format `TCK-######`.

### 5.15 `public.ticket_messages`

```sql
create table public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  author_role public.app_role not null,
  body text not null check (char_length(body) between 1 and 5000),
  attachment_path text,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create index ticket_messages_ticket_idx on public.ticket_messages (ticket_id, created_at);
```

`is_internal = true` messages are staff-only notes; RLS hides them from customers.

### 5.16 `public.activity_events` (customer/account activity)

```sql
create table public.activity_events (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  customer_id uuid references public.profiles (id) on delete cascade,
  admin_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  ip inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index activity_events_customer_idx on public.activity_events (customer_id, created_at desc);
create index activity_events_admin_idx on public.activity_events (admin_id, created_at desc);
create index activity_events_type_idx on public.activity_events (event_type, created_at desc);
```

Event types (text, app-controlled): `account.created`, `account.email_verified`, `auth.login`, `auth.logout`, `deposit.created`, `withdrawal.requested`, `contract.purchased`, `contract.cancelled`, `ticket.created`, `ticket.replied`, `profile.updated`.

### 5.17 `public.security_events`

```sql
create table public.security_events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  email_attempted extensions.citext,
  event_type public.security_event_type not null,
  metadata jsonb not null default '{}'::jsonb,
  ip inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index security_events_created_idx on public.security_events (created_at desc);
create index security_events_type_idx on public.security_events (event_type, created_at desc);
create index security_events_user_idx on public.security_events (user_id, created_at desc);
```

Written by server actions through `record_security_event()` (definer). Rate limiting is enforced in the app/proxy; the table is the record, not the limiter.

### 5.18 `public.audit_logs` (append-only)

```sql
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role public.app_role,
  actor_email text,
  action public.audit_action not null,
  entity_table text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  metadata jsonb not null default '{}'::jsonb,
  ip inet,
  user_agent text,
  request_id text,
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_table, entity_id, created_at desc);
create index audit_logs_action_idx on public.audit_logs (action, created_at desc);
```

Append-only enforcement (all three layers required):

```sql
revoke update, delete, truncate on public.audit_logs from anon, authenticated, service_role;

create or replace function app_private.block_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'APPEND_ONLY_TABLE: %', tg_table_name using errcode = '42501';
end;
$$;

create trigger audit_logs_no_update
  before update or delete on public.audit_logs
  for each row execute function app_private.block_mutation();
```

`service_role` retains `insert` for server-side writes but cannot update/delete. Even the super admin UI has no delete control.

### 5.19 `public.permissions`

```sql
create table public.permissions (
  key text primary key,
  label text not null,
  description text not null default '',
  category text not null,
  sort_order integer not null default 0
);
```

### 5.20 `public.role_permissions`

```sql
create table public.role_permissions (
  role public.app_role not null,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role, permission_key)
);
```

`customer` has no rows. `super_admin` implicitly has every permission via `has_permission()` short-circuit, but rows are still seeded for the UI matrix.

### 5.21 `public.system_settings`

```sql
create table public.system_settings (
  key text primary key,
  value jsonb not null,
  description text not null default '',
  is_public boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
```

Seeded keys:

| key | default | public |
|---|---|---|
| `platform.name` | `"MineCore"` | yes |
| `platform.support_email` | `"support@minecore.example"` | yes |
| `platform.min_deposit_usd` | `100` | yes |
| `platform.min_withdrawal_usd` | `50` | yes |
| `platform.withdrawal_fee_usd` | `10` | yes |
| `platform.default_fee_rate` | `0.10` | no |
| `platform.registration_open` | `true` | yes |
| `platform.maintenance_mode` | `false` | yes |
| `platform.accrual_enabled` | `true` | no |
| `platform.demo_mode` | `true` | no |
| `platform.risk_disclosure_version` | `"2026-01"` | yes |
| `payment.deposit_instructions` | `{ "BTC": "...", "USDT": { "network": "TRC20", "address": "..." }, "bank": { ... } }` | no (RPC only) |
| `referral.code_prefix` | `"MC"` | no |

`payment.deposit_instructions` is never exposed to `anon`; authenticated customers read it through `get_payment_instructions()`.

### 5.22 `public.contact_messages`

```sql
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email extensions.citext not null,
  subject text not null check (char_length(subject) between 3 and 160),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  handled_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
```

Public contact form inserts here with the anon key under an insert-only policy.

---

## 6. Views

All views use `security_invoker = true` so RLS on the underlying tables applies to the caller. Without this, Supabase views run as the view owner and leak data.

```sql
create view public.v_customer_summary
with (security_invoker = true) as
select
  p.id as customer_id,
  p.admin_id,
  p.full_name,
  p.email,
  p.status,
  p.created_at,
  w.available_balance_usd,
  w.pending_balance_usd,
  w.lifetime_deposits_usd,
  w.lifetime_earnings_usd,
  coalesce(c.active_contracts, 0) as active_contracts,
  coalesce(c.total_invested_usd, 0) as total_invested_usd,
  greatest(coalesce(p.last_seen_at, p.created_at), p.created_at) as last_activity_at
from public.profiles p
join public.wallets w on w.customer_id = p.id
left join lateral (
  select
    count(*) filter (where mc.status = 'active') as active_contracts,
    sum(mc.total_price_usd) as total_invested_usd
  from public.mining_contracts mc
  where mc.customer_id = p.id
) c on true
where p.role = 'customer';
```

```sql
create view public.v_contract_performance
with (security_invoker = true) as
select
  mc.id,
  mc.contract_number,
  mc.customer_id,
  mc.admin_id,
  mc.machine_id,
  mc.hashrate_ths,
  mc.status,
  mc.start_at,
  mc.end_at,
  mc.estimated_daily_output_usd,
  coalesce(sum(ma.net_output_usd), 0) as accrued_net_usd,
  coalesce(sum(ma.gross_output_usd), 0) as accrued_gross_usd,
  coalesce(avg(ma.uptime_ratio), 1) as avg_uptime_ratio
from public.mining_contracts mc
left join public.mining_accruals ma on ma.contract_id = mc.id
group by mc.id;
```

```sql
create view public.v_admin_finance_daily
with (security_invoker = true) as
select
  admin_id,
  date_trunc('day', created_at)::date as day,
  sum(case when entry_type = 'deposit' then amount_usd else 0 end) as deposits_usd,
  sum(case when entry_type = 'withdrawal' then -amount_usd else 0 end) as withdrawals_usd,
  sum(case when entry_type = 'contract_purchase' then -amount_usd else 0 end) as contract_sales_usd,
  sum(case when entry_type = 'mining_earning' then amount_usd else 0 end) as earnings_usd
from public.ledger_entries
group by admin_id, date_trunc('day', created_at);
```

The customer Transactions page merges `ledger_entries` with pending `deposits`/`withdrawals` in the data layer rather than a union view, so pending items can show their own status vocabulary.

---

## 7. Helper functions (`app_private`)

All are `stable`/`volatile` as noted, `security definer`, `set search_path = ''`, owned by `postgres`, and granted only to the roles that need them.

```sql
create or replace function app_private.current_app_role()
returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.status = 'active';
$$;

create or replace function app_private.is_super_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(app_private.current_app_role() = 'super_admin', false);
$$;

create or replace function app_private.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(app_private.current_app_role() in (
    'super_admin', 'finance_admin', 'operations_admin',
    'support', 'compliance', 'analyst'
  ), false);
$$;

create or replace function app_private.has_permission(p_permission text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    app_private.is_super_admin()
    or exists (
      select 1
      from public.role_permissions rp
      where rp.role = app_private.current_app_role()
        and rp.permission_key = p_permission
    );
$$;
```

```sql
create or replace function app_private.manages_customer(p_customer_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    app_private.is_super_admin()
    or (
      app_private.is_staff()
      and exists (
        select 1
        from public.profiles p
        where p.id = p_customer_id
          and p.role = 'customer'
          and p.admin_id = (select auth.uid())
      )
    );
$$;

create or replace function app_private.can_access_customer(p_customer_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    p_customer_id = (select auth.uid())
    or app_private.manages_customer(p_customer_id);
$$;
```

`current_app_role()` returns null when the profile is suspended or missing, which instantly revokes all staff capabilities.

`redact_jsonb` and `write_audit`:

```sql
create or replace function app_private.redact_jsonb(p_payload jsonb)
returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare
  v_result jsonb := p_payload;
begin
  if v_result is null then
    return null;
  end if;
  v_result := v_result - 'token_hash' - 'password' - 'otp' - 'secret';
  if v_result ? 'bank_account_number' then
    v_result := jsonb_set(v_result, '{bank_account_number}',
      to_jsonb('****' || right(v_result->>'bank_account_number', 4)));
  end if;
  if v_result ? 'destination_address' then
    v_result := jsonb_set(v_result, '{destination_address}',
      to_jsonb(left(v_result->>'destination_address', 6) || '...' ||
               right(v_result->>'destination_address', 4)));
  end if;
  return v_result;
end;
$$;

create or replace function app_private.write_audit(
  p_actor_id uuid,
  p_action public.audit_action,
  p_entity_table text,
  p_entity_id text,
  p_before jsonb,
  p_after jsonb,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_role public.app_role;
  v_email text;
begin
  select p.role, p.email::text into v_role, v_email
  from public.profiles p where p.id = p_actor_id;

  insert into public.audit_logs (
    actor_id, actor_role, actor_email, action, entity_table, entity_id,
    before, after, metadata, ip, user_agent, request_id
  ) values (
    p_actor_id, v_role, v_email, p_action, p_entity_table, p_entity_id,
    app_private.redact_jsonb(p_before), app_private.redact_jsonb(p_after), p_metadata,
    nullif(split_part(current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for', ',', 1), '')::inet,
    current_setting('request.headers', true)::jsonb ->> 'user-agent',
    current_setting('request.headers', true)::jsonb ->> 'x-request-id'
  );
end;
$$;
```

`write_audit` is revoked from `authenticated`; only RPCs and triggers call it.

`sync_customer_admin()` trigger function (before insert/update on every customer-scoped table):

```sql
create or replace function app_private.sync_customer_admin()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid;
begin
  select p.admin_id into v_admin
  from public.profiles p
  where p.id = new.customer_id and p.role = 'customer';

  if v_admin is null then
    raise exception 'CUSTOMER_NOT_ENROLLED' using errcode = '23514';
  end if;

  if new.admin_id is null then
    new.admin_id := v_admin;
  elsif new.admin_id <> v_admin then
    raise exception 'ADMIN_SCOPE_MISMATCH' using errcode = '23514';
  end if;

  return new;
end;
$$;
```

Applied `before insert or update of customer_id` on `mining_contracts`, `mining_accruals`, `wallets`, `ledger_entries`, `deposits`, `withdrawals`, `payout_methods`, `notifications`, `support_tickets`, `activity_events`. This prevents a crafted insert from writing into another admin's scope even if a policy is later loosened.

---

## 8. RLS strategy

### 8.1 Rules

1. Every table: `alter table ... enable row level security;`
2. Customer reads: `self(customer_id)` / `id = auth.uid()`.
3. Admin reads: `manages(customer_id)` which is `admin_id = auth.uid()` for staff, all for super admin.
4. Staff capabilities: `perm('...')` for writes. Read-only roles get `select` only.
5. Writes to money, status workflows and roles go through RPCs; direct table `insert/update/delete` is revoked where possible.
6. `service_role` bypasses RLS. It is used only in server-only modules for auth admin operations, seeding and cron, never shipped to the client.
7. No policy for `anon` on business tables. `anon` can only read published machine data and insert contact messages.

### 8.2 Grants baseline

```sql
revoke all on all tables in schema public from anon, authenticated;

grant select on public.mining_machines to anon, authenticated;
grant insert on public.contact_messages to anon;
grant select on public.profiles, public.wallets, public.ledger_entries,
  public.mining_contracts, public.mining_accruals, public.deposits,
  public.withdrawals, public.payout_methods, public.notifications,
  public.support_tickets, public.ticket_messages, public.referral_codes,
  public.system_settings, public.permissions, public.role_permissions
  to authenticated;
grant update (full_name, phone, country, timezone, marketing_opt_in, avatar_path)
  on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant insert on public.ticket_messages to authenticated;
grant update (status, assigned_to, last_message_at) on public.support_tickets to authenticated;
grant insert on public.activity_events to authenticated; -- only via policy for own actor
```

RLS then narrows rows. Financial tables (`wallets`, `ledger_entries`, `mining_contracts`, `mining_accruals`, `deposits`, `withdrawals`) have **no** insert/update/delete grants to `authenticated` at all; all mutations are definer RPCs.

### 8.3 Policy matrix

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | `id = auth.uid() or self(id)` | none (trigger/service) | self: `id = auth.uid()`; staff: `manages(id) and perm('customers.update')` | none |
| `referral_codes` | `admin_id = auth.uid() or super()` | `admin_id = auth.uid() and perm('referrals.manage_own')`, or `super()` | same as insert | none |
| `admin_invites` | `super() and perm('admins.read')` | none (RPC) | none (RPC) | none |
| `mining_machines` | `status = 'active'` for anon/auth; `perm('machines.read')` sees all | `perm('machines.write')` | `perm('machines.write')` | none (retire only) |
| `maintenance_windows` | `perm('operations.read')` | `perm('operations.manage')` | `perm('operations.manage')` | `perm('operations.manage')` |
| `wallets` | `self(customer_id)` | none (trigger) | none (RPC) | none |
| `ledger_entries` | `self(customer_id)` | none (RPC) | none | none |
| `mining_contracts` | `self(customer_id)` | none (RPC) | none (RPC) | none |
| `mining_accruals` | `self(customer_id)` | none (RPC/cron) | none | none |
| `deposits` | `self(customer_id)` | none (RPC) | none (RPC) | none |
| `withdrawals` | `self(customer_id)` | none (RPC) | none (RPC) | none |
| `payout_methods` | `self(customer_id)` | `own() and method is not null` | `own()` | `own()` |
| `notifications` | `self(customer_id)` | none (RPC) | `own() and read_at is not null` (column grant only `read_at`) | none |
| `support_tickets` | `self(customer_id)` | `own()` | staff: `manages(customer_id) and perm('tickets.reply')` | none |
| `ticket_messages` | `self(t.customer_id) and (not is_internal or staff())` via ticket join | `author_id = auth.uid() and self(t.customer_id) and (not is_internal or staff())` | none | none |
| `activity_events` | staff: `perm('activity.read') and (super() or admin_id = auth.uid())` | `actor_id = auth.uid() and (customer_id = auth.uid() or manages(customer_id))` | none | none |
| `security_events` | `perm('security.read')` | none (RPC) | none | none |
| `audit_logs` | `super()` or (`perm('audit.read')` and (`actor_id = auth.uid()` or `current_app_role() = 'compliance'`)) | none (RPC/trigger) | none | none |
| `permissions` | `staff()` | none | none | none |
| `role_permissions` | `staff()` | none (RPC) | none (RPC) | none |
| `system_settings` | `is_public` for all; `perm('settings.read')` for all rows | none | none (RPC) | none |
| `contact_messages` | `perm('tickets.read')` | `anon, authenticated` (insert-only) | `perm('tickets.reply')` (status/handled_by) | none |

Policy examples (patterns repeat):

```sql
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or app_private.can_access_customer(id));

create policy machines_public_read on public.mining_machines
  for select to anon, authenticated
  using (status = 'active');

create policy machines_staff_read on public.mining_machines
  for select to authenticated
  using (app_private.has_permission('machines.read'));

create policy machines_staff_write on public.mining_machines
  for all to authenticated
  using (app_private.has_permission('machines.write'))
  with check (app_private.has_permission('machines.write'));

create policy wallets_select on public.wallets
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy deposits_select on public.deposits
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy tickets_customer_insert on public.support_tickets
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and status = 'open'
    and admin_id = (select admin_id from public.profiles where id = (select auth.uid()))
  );

create policy ticket_messages_read on public.ticket_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and app_private.can_access_customer(t.customer_id)
        and (not is_internal or app_private.is_staff())
    )
  );

create policy audit_logs_read on public.audit_logs
  for select to authenticated
  using (
    app_private.is_super_admin()
    or (
      app_private.has_permission('audit.read')
      and (
        actor_id = (select auth.uid())
        or app_private.current_app_role() = 'compliance'
      )
    )
  );
```

### 8.4 Profile mutation guard

RLS cannot express "column X may not change". A trigger enforces it:

```sql
create or replace function app_private.guard_profile_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new; -- service role / definer sync
  end if;

  if new.id = (select auth.uid()) then
    if new.role <> old.role
       or new.status <> old.status
       or new.admin_id is distinct from old.admin_id
       or new.email <> old.email then
      raise exception 'PROFILE_FIELD_IMMUTABLE' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.role <> old.role or new.admin_id is distinct from old.admin_id then
    if not app_private.has_permission('customers.change_role') then
      raise exception 'ROLE_CHANGE_FORBIDDEN' using errcode = '42501';
    end if;
  end if;

  if new.status <> old.status and not app_private.has_permission('customers.suspend') then
    raise exception 'STATUS_CHANGE_FORBIDDEN' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function app_private.guard_profile_update();
```

---

## 9. RPC workflows (`public`)

All RPCs are `security definer`, `set search_path = ''`, check permissions, and write audit + activity rows. They raise SQLSTATE `42501` for authorization failures and `P0001` with a machine-readable message for business failures (`INSUFFICIENT_FUNDS`, `REFERRAL_CODE_INVALID`, `CONTRACT_NOT_ACTIVE`, ...).

### 9.1 Auth / enrollment

```sql
public.handle_new_user() returns trigger
public.handle_user_confirmed() returns trigger
public.handle_user_updated() returns trigger
public.validate_referral_code(p_code text)
  returns table (valid boolean, admin_name text, code text)
public.create_referral_code(p_admin_id uuid, p_label text, p_max_uses integer default null)
  returns text
public.reassign_customer(p_customer_id uuid, p_new_admin_id uuid) returns void
public.deactivate_admin(p_admin_id uuid, p_transfer_to uuid) returns void
public.invite_admin(p_email extensions.citext, p_role public.app_role) returns uuid
```

`handle_new_user()` behavior:

1. Read `new.raw_app_meta_data` -> `account_type`.
2. If `account_type = 'staff'`: validate `role` is a staff role, insert `profiles` with `role`, `status='active'`, `admin_id=null`, `referral_code_used=null`. Return.
3. Otherwise: read `new.raw_user_meta_data->>'referral_code'`, uppercase/trim.
4. If empty -> `raise exception 'REFERRAL_CODE_REQUIRED'`.
5. `select ... from referral_codes where code = v_code and status = 'active' and (max_uses is null or uses_count < max_uses) for update`.
6. If not found -> `raise exception 'REFERRAL_CODE_INVALID'`.
7. Insert `profiles` (role `customer`, status `pending_verification`, `admin_id`, `referral_code_used`), `wallets` row, welcome notification, `account.created` activity event.
8. Increment `referral_codes.uses_count`.
9. Return `new`.

Because this is an `after insert` trigger on `auth.users`, an exception aborts the signup. The register server action also calls `validate_referral_code()` first for a friendly error, but the trigger is the authority.

`handle_user_confirmed()`: on `email_confirmed_at` changing from null to non-null, set `profiles.status = 'active'` (only from `pending_verification`), insert `account.email_verified` activity and a notification.

`handle_user_updated()`: sync `profiles.email` and `phone` from `auth.users`; update `last_seen_at` is handled by the app, not this trigger.

`reassign_customer()`: super admin only. Locks the customer profile, updates `profiles.admin_id`, then updates `admin_id` on `mining_contracts`, `mining_accruals`, `deposits`, `withdrawals`, `notifications`, `support_tickets`, `payout_methods`, `activity_events` for that customer in one transaction. Writes `reassign` audit row with before/after admin ids. This is the only path that changes enrollment.

`deactivate_admin()`: super admin only. Refuses if the admin still owns customers unless `p_transfer_to` is provided; then reassigns all customers in the transaction, sets the admin profile `status='suspended'`, revokes pending invites, writes audit. Admins cannot be deleted while they own customers or have audit history.

### 9.2 Ledger

```sql
public.post_ledger_entry(
  p_customer_id uuid,
  p_bucket public.ledger_bucket,
  p_amount_usd numeric,
  p_entry_type public.ledger_entry_type,
  p_reference_type text,
  p_reference_id uuid,
  p_description text,
  p_idempotency_key text default null
) returns uuid

public.post_ledger_transfer(
  p_customer_id uuid,
  p_from public.ledger_bucket,
  p_to public.ledger_bucket,
  p_amount_usd numeric,
  p_entry_type public.ledger_entry_type,
  p_reference_type text,
  p_reference_id uuid,
  p_description text,
  p_idempotency_key text default null
) returns uuid
```

`post_ledger_entry`:

1. Reject `p_amount_usd = 0`.
2. `select ... from wallets where customer_id = ... for update` (serializes concurrent money movements).
3. If `p_idempotency_key` exists and a ledger row with it exists, return that id (safe retry).
4. Compute `v_balance = wallet.<bucket> + p_amount_usd`; reject `< 0` with `INSUFFICIENT_FUNDS`.
5. Insert `ledger_entries` with `balance_after_usd = v_balance`.
6. Update the wallet bucket, plus `lifetime_deposits_usd` when `entry_type='deposit' and amount > 0`, and `lifetime_earnings_usd` when `entry_type='mining_earning'`.
7. Return the ledger id.

`post_ledger_transfer` calls the same primitive twice with one `entry_group` (debit source bucket, credit destination bucket) so a withdrawal hold is atomic.

### 9.3 Contracts and accrual

```sql
public.purchase_contract(
  p_machine_id uuid,
  p_hashrate_ths numeric,
  p_duration_days integer,
  p_idempotency_key text
) returns uuid

public.cancel_contract(p_contract_id uuid, p_reason text) returns void

public.accrue_contract(p_contract_id uuid, p_until timestamptz default now())
  returns numeric

public.accrue_all_contracts(p_until timestamptz default now())
  returns integer
```

`purchase_contract`:

1. `v_customer := auth.uid()`; require role `customer` and `status='active'`.
2. Lock the machine row `for update`; require `status='active'` and `capacity_ths - rented_ths >= p_hashrate_ths` and `p_hashrate_ths >= minimum_rental_ths` and `p_duration_days >= minimum_duration_days`.
3. `v_total := round(p_hashrate_ths * unit_price * p_duration_days, 2)`.
4. Insert contract (`pending`, `contract_number = next_contract_number()`, snapshot projected rate, `fee_rate` from settings).
5. `perform post_ledger_entry(customer, 'available', -v_total, 'contract_purchase', 'contract', contract_id, ...)`; insufficient funds aborts the transaction.
6. Update contract to `active`, `start_at=now()`, `end_at=now()+duration`, `last_accrued_at=start_at`.
7. `update mining_machines set rented_ths = rented_ths + p_hashrate_ths`. Do **not** change `status`: a full machine stays `active` and is shown as "Fully rented" because `rented_ths = capacity_ths`.
8. Insert activity + notification + audit (actor = customer, action `create`).

`cancel_contract` (staff, `contracts.cancel`): only `active`/`suspended` contracts; sets `cancelled`, stores reason, releases `rented_ths` (clamped at 0), posts a pro-rata refund via `post_ledger_entry(..., 'contract_refund', ...)` only if the business rules in `system_settings.platform.refund_policy` allow it, and audits `status_change`.

`accrue_contract`:

1. Lock contract `for update`; return 0 unless `status='active'`.
2. `v_from = greatest(coalesce(last_accrued_at, start_at), start_at)`; `v_to = least(p_until, end_at)`.
3. If `v_to <= v_from`: if `p_until >= end_at`, complete the contract; return 0.
4. `v_hours = epoch(v_to - v_from)/3600`.
5. Downtime from overlapping `maintenance_windows` where `affects_accrual`; `v_uptime = clamp(1 - downtime_hours/v_hours, 0, 1)`.
6. `v_gross = round(hashrate_ths * projected_daily_output_usd_per_ths * (v_hours/24) * v_uptime, 6)`.
7. `v_fee = round(v_gross * fee_rate, 6)`; `v_net = v_gross - v_fee`.
8. Insert accrual with `on conflict (contract_id, period_end) do nothing returning id`. If null, another run already handled it; return 0.
9. `post_ledger_entry(customer, 'available', v_net, 'mining_earning', 'mining_accrual', accrual_id, ...)`.
10. Update contract `last_accrued_at = v_to`, `accrued_total_usd += v_net`; set `completed` when `v_to >= end_at`, and release `rented_ths` on the machine.
11. Insert `mining.accrued` activity (system actor) and notification only for meaningful amounts (>= $0.01) to avoid spam.

`accrue_all_contracts`: iterates active contracts with `end_at > now() - interval '1 day'`, calls `accrue_contract`, returns count. Scheduled by `pg_cron` hourly, gated by `platform.accrual_enabled`.

### 9.4 Deposits and withdrawals

```sql
public.create_deposit(
  p_method public.payment_method,
  p_amount_usd numeric,
  p_asset public.crypto_asset default null,
  p_network text default null,
  p_tx_hash text default null,
  p_proof_path text default null,
  p_bank_reference text default null
) returns uuid

public.review_deposit(
  p_deposit_id uuid,
  p_decision text, -- 'confirm' | 'reject' | 'fail' | 'start_review'
  p_reason text default null
) returns void

public.request_withdrawal(
  p_method public.payment_method,
  p_amount_usd numeric,
  p_destination jsonb,
  p_payout_method_id uuid default null
) returns uuid

public.review_withdrawal(
  p_withdrawal_id uuid,
  p_decision text, -- 'approve' | 'reject' | 'mark_completed' | 'require_verification' | 'start_processing'
  p_reason text default null,
  p_tx_hash text default null
) returns void

public.get_payment_instructions() returns jsonb
```

- `create_deposit`: customer only; amount >= `platform.min_deposit_usd`; reference `DEP-YYYYMMDD-XXXX`; status `pending`; audit `create`; activity `deposit.created`.
- `review_deposit`: `perm('deposits.approve')` / `perm('deposits.reject')`. `start_review` moves `pending -> processing`. On `confirm`: post ledger `deposit` credit, set `confirmed_at`, notify customer, audit `approve`. On `reject`/`fail`: require reason, audit `reject`, notify. Idempotent: only transitions from `pending`/`processing`; a second confirm raises `DEPOSIT_ALREADY_REVIEWED`.
- `request_withdrawal`: customer only; amount >= min; fee from settings; status must be `active`; `post_ledger_transfer(available -> pending)`; create row `pending`; audit + activity.
- `review_withdrawal`: `approve` requires `perm('withdrawals.approve')`, sets `approved_by/at`, status `approved`; `start_processing` moves `approved -> processing`; `require_verification` sets `verification_required` (compliance can use `customers.suspend`? no - use `withdrawals.reject` or a dedicated flow; MVP: finance/compliance with `withdrawals.approve`); `mark_completed` requires `perm('withdrawals.mark_paid')`, debits `pending`, sets `completed` + `paid_at`, stores tx hash; `reject` requires `perm('withdrawals.reject')`, transfers `pending -> available`, stores reason. Every transition audited and notified.
- `get_payment_instructions`: authenticated customer only; returns `payment.deposit_instructions` with secrets removed. Never exposed via `system_settings` select.

### 9.5 Reads for dashboards

```sql
public.get_customer_dashboard() returns jsonb
public.get_admin_overview() returns jsonb
public.get_financial_report(p_from date, p_to date, p_admin_id uuid default null) returns jsonb
public.list_staff() returns table (id uuid, full_name text, role public.app_role)
public.mark_notifications_read(p_ids uuid[] default null) returns integer
public.record_activity(p_event_type text, p_metadata jsonb default '{}') returns void
public.record_security_event(
  p_event_type public.security_event_type,
  p_email extensions.citext default null,
  p_metadata jsonb default '{}'
) returns void
```

- `get_customer_dashboard`: wallet, active contract count, next payout estimate, unread notifications, recent transactions. Scope is `auth.uid()` only.
- `get_admin_overview`: `auth.uid()` scope (super admin may pass `p_admin_id`), totals for customers, active contracts, deposits pending, withdrawals pending, 30-day revenue, 7-day chart series.
- `get_financial_report`: permission `reports.read`; returns daily series + totals for the requested range, scoped to the admin unless super admin.
- `list_staff`: permission `tickets.assign` or `admins.read`; returns active staff only (needed for assignment dropdowns, since staff cannot read other staff profiles).
- `mark_notifications_read`: updates only `read_at` for rows owned by `auth.uid()`.
- `record_activity` / `record_security_event`: definer inserts; `record_security_event` is executable by `anon` so login failures can be recorded, with IP/user-agent taken from request headers. Rate limiting is an app/proxy concern (see BUILD_PLAN blocker B-08).

---

## 10. Triggers

| Trigger | Table | Timing | Function |
|---|---|---|---|
| `on_auth_user_created` | `auth.users` | after insert | `public.handle_new_user()` |
| `on_auth_user_confirmed` | `auth.users` | after update of `email_confirmed_at` | `public.handle_user_confirmed()` |
| `on_auth_user_updated` | `auth.users` | after update of `email`, `phone` | `public.handle_user_updated()` |
| `profiles_updated_at` | `profiles` | before update | `app_private.set_updated_at()` |
| `profiles_guard_update` | `profiles` | before update | `app_private.guard_profile_update()` |
| `machines_updated_at` | `mining_machines` | before update | `app_private.set_updated_at()` |
| `contracts_updated_at` | `mining_contracts` | before update | `app_private.set_updated_at()` |
| `deposits_updated_at` | `deposits` | before update | `app_private.set_updated_at()` |
| `withdrawals_updated_at` | `withdrawals` | before update | `app_private.set_updated_at()` |
| `tickets_updated_at` | `support_tickets` | before update | `app_private.set_updated_at()` |
| `referral_codes_updated_at` | `referral_codes` | before update | `app_private.set_updated_at()` |
| `settings_updated_at` | `system_settings` | before update | `app_private.set_updated_at()` |
| `*_sync_admin` | customer-scoped tables | before insert/update of `customer_id` | `app_private.sync_customer_admin()` |
| `*_audit` | machines, contracts, deposits, withdrawals, profiles, referral_codes, role_permissions, system_settings, admin_invites | after insert/update/delete | `app_private.audit_row()` |
| `audit_logs_no_update` | `audit_logs` | before update/delete | `app_private.block_mutation()` |
| `ledger_entries_no_update` | `ledger_entries` | before update/delete | `app_private.block_mutation()` |
| `*_notify_status` | deposits, withdrawals, support_tickets | after update of `status` | `app_private.notify_status_change()` |

`audit_row()` only writes when the actor is staff or null (service/cron). Customer actions go to `activity_events` via the RPCs, avoiding duplicate noise.

`notify_status_change()` maps table + status to a notification type/title and inserts a `notifications` row for the customer. It never notifies on internal-only transitions.

---

## 11. Storage

| Bucket | Public | Max size | MIME | Path convention |
|---|---|---|---|---|
| `machine-images` | yes | 5 MB | image/jpeg, image/png, image/webp, image/avif | `<machine_id>/<uuid>.<ext>` |
| `avatars` | yes | 2 MB | image/jpeg, image/png, image/webp | `<profile_id>/<uuid>.<ext>` |
| `deposit-proofs` | no | 10 MB | image/jpeg, image/png, application/pdf | `<customer_id>/<uuid>.<ext>` |
| `ticket-attachments` | no | 10 MB | image/jpeg, image/png, application/pdf | `<customer_id>/<ticket_id>/<uuid>.<ext>` |

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('machine-images', 'machine-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('deposit-proofs', 'deposit-proofs', false, 10485760, array['image/jpeg','image/png','application/pdf']),
  ('ticket-attachments', 'ticket-attachments', false, 10485760, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;
```

Policies:

```sql
create policy machine_images_read on storage.objects
  for select to public using (bucket_id = 'machine-images');

create policy machine_images_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'machine-images' and app_private.has_permission('machines.write'));

create policy avatars_read on storage.objects
  for select to public using (bucket_id = 'avatars');

create policy avatars_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy deposit_proofs_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'deposit-proofs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy deposit_proofs_staff_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'deposit-proofs'
    and app_private.has_permission('deposits.read')
    and app_private.manages_customer(((storage.foldername(name))[1])::uuid)
  );

create policy deposit_proofs_owner_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deposit-proofs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy ticket_attachments_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'ticket-attachments'
    and app_private.can_access_customer(((storage.foldername(name))[1])::uuid)
  );

create policy ticket_attachments_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'ticket-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
```

Deleting a storage object is allowed only for the owner folder and for `machine-images` staff with `machines.write`. No public write anywhere.

---

## 12. Referral and enrollment lifecycle

1. Super admin creates an admin (`invite_admin`) -> `profiles` row with staff role, `admin_id = null`, one auto-generated active referral code.
2. Admin shares `https://<host>/r/<CODE>` (or `/register?ref=<CODE>`).
3. `/r/<CODE>` route handler redirects to `/register?ref=<CODE>` (preserving the code; 302, no caching).
4. Register page calls `validate_referral_code(code)` to show the admin's display name ("You are registering under Jane Doe") or a clear invalid-code state. Registration is impossible without a valid code.
5. `supabase.auth.signUp` passes `options.data.referral_code` (user metadata) and `emailRedirectTo`.
6. `handle_new_user` validates the code under a row lock, sets `admin_id`, creates the wallet, increments `uses_count`.
7. Customer verifies email/OTP -> `profiles.status = 'active'`.
8. Every customer-scoped row gets `admin_id` from the profile via `sync_customer_admin()`; RLS filters on it.
9. Only that admin (and super admin) can see or act on the customer. A second admin querying the same UUID gets zero rows.
10. Super admin can reassign a customer with `reassign_customer()` (audited) and can deactivate an admin only after transferring their customers.

Edge cases:

- Invalid/expired/revoked/paused code -> signup rejected before auth user creation where possible; trigger is the backstop.
- Code exhausted (`max_uses`) -> rejected.
- Customer attempts to change `admin_id` -> trigger raises `PROFILE_FIELD_IMMUTABLE`.
- Admin attempts to read another admin's customer -> RLS returns no rows; UI shows 404, not 403, to avoid leaking existence.
- Admin suspended -> `current_app_role()` returns null; all staff policies fail immediately; proxy/layout redirects to login with a "access suspended" message.

---

## 13. Ledger invariants and reconciliation

Reconciliation query (run in Phase 7 and as a nightly job):

```sql
select
  w.customer_id,
  w.available_balance_usd,
  coalesce(sum(le.amount_usd) filter (where le.bucket = 'available'), 0) as ledger_available,
  w.pending_balance_usd,
  coalesce(sum(le.amount_usd) filter (where le.bucket = 'pending'), 0) as ledger_pending
from public.wallets w
left join public.ledger_entries le on le.wallet_id = w.id
group by w.id
having w.available_balance_usd <> coalesce(sum(le.amount_usd) filter (where le.bucket = 'available'), 0)
    or w.pending_balance_usd <> coalesce(sum(le.amount_usd) filter (where le.bucket = 'pending'), 0);
```

Expected result: zero rows. Any row is a P0 incident; freeze payouts, investigate, correct with an `adjustment` entry (never an update).

Additional invariants:

- Sum of all `available + pending` ledger amounts equals customer equity held on platform.
- Every `contract_purchase` has a matching `contract` row and `total_price_usd = -amount_usd`.
- Every `mining_earning` has a matching `mining_accruals` row with `ledger_entry_id`.
- Every `withdrawal` in `completed` status has a `pending` debit equal to `-amount_usd`.
- No wallet balance is negative (DB check constraints).

---

## 14. Accrual model (honesty rules)

- Accrual uses a **snapshot** of `projected_daily_output_usd_per_ths` taken at purchase. Later catalog edits never change an existing contract's projections.
- The UI labels all projected figures as "estimated", "projected", or "illustrative", with a variance note. No page may state or imply guaranteed daily profit.
- `estimated_daily_output_usd` is a projection, not a promise. The contract detail page shows actual accrued vs projected and the variance percentage.
- Accruals stop at `end_at`, pause when `status='suspended'`, and never run for cancelled contracts.
- Maintenance downtime reduces the uptime ratio only when `affects_accrual = true`.
- Accrual runs are idempotent per `(contract_id, period_end)` and safe to re-run.
- Minimum accrual threshold: skip ledger posting below $0.000001 to avoid dust rows; carry forward by not advancing `last_accrued_at` for skipped dust. (Implementation detail: if `v_net = 0`, still advance the period but skip the ledger row.)

---

## 15. Activity vs audit taxonomy

| Concern | Table | Who is the actor | Visible to |
|---|---|---|---|
| Customer behaviour/timeline | `activity_events` | customer or system | owning admin, super admin, compliance |
| Security signals | `security_events` | anonymous or customer | super admin, compliance |
| Staff actions on data | `audit_logs` | staff | super admin, compliance, own actions for other staff |
| Customer-facing messages | `notifications` | system/staff | the customer, owning admin |

Audit `entity_table` values: `profiles`, `referral_codes`, `admin_invites`, `mining_machines`, `maintenance_windows`, `mining_contracts`, `deposits`, `withdrawals`, `support_tickets`, `role_permissions`, `system_settings`.

Audit `action` mapping: insert -> `create`, update -> `update`, delete -> `delete`; workflow RPCs use `approve`/`reject`/`status_change`/`reassign`/`role_change`/`settings_change`.

Retention: audit logs are retained indefinitely (append-only). Activity/security events may be pruned after 24 months by a super admin maintenance job (out of scope for MVP; documented only).

---

## 16. Migration order

| # | File (suggested) | Contents |
|---|---|---|
| 1 | `20261220000100_extensions.sql` | `citext`, `pgcrypto`, `pg_trgm`, `pg_cron`, `app_private` schema, grants |
| 2 | `20261220000200_enums.sql` | All `create type` statements |
| 3 | `20261220000300_identity.sql` | `profiles`, `referral_codes`, `admin_invites` + indexes |
| 4 | `20261220000400_catalog.sql` | `mining_machines`, `maintenance_windows` + indexes |
| 5 | `20261220000500_finance_core.sql` | `wallets`, `ledger_entries`, `mining_contracts`, `mining_accruals` + indexes |
| 6 | `20261220000600_requests.sql` | `deposits`, `withdrawals`, `payout_methods` + indexes |
| 7 | `20261220000700_comms.sql` | `notifications`, `support_tickets`, `ticket_messages`, `contact_messages` |
| 8 | `20261220000800_governance.sql` | `permissions`, `role_permissions`, `system_settings`, `activity_events`, `security_events`, `audit_logs` |
| 9 | `20261220000900_helpers.sql` | `app_private` functions (`current_app_role`, `is_staff`, `has_permission`, `manages_customer`, `can_access_customer`, `redact_jsonb`, `write_audit`, `set_updated_at`, `block_mutation`) |
| 10 | `20261220001000_triggers.sql` | `sync_customer_admin`, `guard_profile_update`, `audit_row`, `notify_status_change`, auth triggers, updated_at triggers, append-only triggers |
| 11 | `20261220001100_rpcs.sql` | Enrollment, ledger, contracts, accrual, deposits, withdrawals, dashboard reads |
| 12 | `20261220001200_views.sql` | `v_customer_summary`, `v_contract_performance`, `v_admin_finance_daily` |
| 13 | `20261220001300_grants.sql` | Table/function grants and revokes |
| 14 | `20261220001400_rls.sql` | `enable row level security` + all policies |
| 15 | `20261220001500_storage.sql` | Buckets and `storage.objects` policies |
| 16 | `20261220001600_seed_reference.sql` | Permissions, role_permissions, settings, cron schedule |

Ordering note: helper functions are needed by triggers and policies, so they precede both. `auth.users` triggers are created last among triggers because they depend on `profiles` and `referral_codes`. Policies are created after grants so the migration fails loudly if a grant is missing.

Cron:

```sql
select cron.schedule(
  'minecore-accrue-hourly',
  '0 * * * *',
  $$ select public.accrue_all_contracts(); $$
);
```

The function itself checks `platform.accrual_enabled` and exits when disabled.

---

## 17. Seed data plan

Reference seed (idempotent, committed as `supabase/seed.sql`):

- All permission rows and the role-permission matrix from `docs/BUILD_PLAN.md` section 11.
- `system_settings` defaults from 5.21.
- No real users, no real bank details. `payment.deposit_instructions` seeded with obvious placeholders (`DEMO-BTC-ADDRESS`, `DEMO-BANK-ACCOUNT`).

Demo seed (`scripts/seed-demo.mjs`, service role, only when `DEMO_MODE=true`):

- 1 super admin, 2 admins (finance + operations), 6 customers (3 under each admin).
- 8 machines (6 published, 1 draft, 1 maintenance) with realistic manufacturers/models but **no fabricated brand logos**.
- 12 contracts across `active`, `completed`, `pending`, `suspended`, `cancelled`; 45 days of accruals for active ones.
- Deposits and withdrawals in every status, tickets in every status, notifications, activity, and audit rows from the admin actions.
- All demo profiles `is_demo = true`, emails `*@demo.minecore.local`, tx hashes prefixed `demo_`, no real PII.
- Cleanup: `scripts/reset-demo.mjs` deletes demo profiles (cascades) and demo machines, never touching non-demo rows.

Demo credentials are documented in `docs/BUILD_PLAN.md` and never used in production.

---

## 18. Security checklist for the migration

- [ ] `app_private` not exposed through PostgREST.
- [ ] Every definer function has `set search_path = ''` and schema-qualified identifiers.
- [ ] `revoke all on function ... from public` for every function; explicit `grant execute`.
- [ ] `revoke all on all tables in schema public from anon, authenticated` before granting the minimum.
- [ ] RLS enabled on every public table; policy coverage verified per table.
- [ ] `wallets`, `ledger_entries`, `mining_contracts`, `mining_accruals`, `deposits`, `withdrawals`: no direct write grants to `authenticated`.
- [ ] `audit_logs` and `ledger_entries`: update/delete revoked from all API roles, blocked by trigger.
- [ ] Views use `security_invoker = true`.
- [ ] Storage buckets private where required; folder ownership enforced.
- [ ] Service role key never referenced in client components or `NEXT_PUBLIC_*`.
- [ ] Auth trigger rejects signup without a valid referral code.
- [ ] Staff authorization data only in `raw_app_meta_data`.
- [ ] `profiles` trigger blocks self role/status/admin changes.
- [ ] Ledger reconciliation query returns zero rows on seed data.
- [ ] Two-admin isolation test passes with real JWTs (Phase 7).

---

## 19. Open questions (must be resolved before Phase 3 migrations)

1. **Currency/network coverage**: the enum currently lists BTC, ETH, USDT, USDC, LTC, DOGE, KAS, ETC, BNB to match `lib/constants.ts`. Which networks exactly (TRC20/ERC20/BEP20)? `crypto_asset` + `network` text supports any; the deposit instructions must be final.
2. **Fee model**: flat withdrawal fee (`$10`) or percentage? Currently a flat setting; the schema supports either via `fee_usd` computed in the RPC.
3. **Contract suspension semantics**: can a customer pause a contract (and does `end_at` extend)? Schema supports `suspended`; no RPC yet. Decide before Phase 4 checkout copy.
4. **KYC**: out of scope for MVP, but compliance role exists and `lib/types.ts` currently includes `kycStatus`. Either remove `kycStatus` from the UI types or reserve an explicit `kyc_status` column; do not show KYC status in the MVP UI without a real flow.
5. **Payout automation**: MVP is manual payout + `mark_paid`. On-chain automation/webhooks are out of scope.
6. **Data retention**: activity/security event retention period (proposed 24 months).
7. **Tax/reporting**: financial reports are operational, not statutory. Confirm with the operator before claiming compliance.
8. **Referral attribution**: can a customer be reassigned after first deposit? Proposed: only by super admin, audited, with a reason.

---

## 20. Reconciliation with in-progress `lib/types.ts` (added 2026-12-20)

A parallel builder session created `lib/types.ts`, `lib/constants.ts` and `lib/utils.ts` before this architecture was written. The database model in this document is canonical. Task **P1-16** updates the TypeScript domain types to match before any Supabase adapter is written. Until then, the TS files are treated as UI/demo types only.

| TS (`lib/types.ts`) | Canonical DB | Required action |
|---|---|---|
| `Role` = `support` / `compliance` / `analyst` | `app_role` uses the same short values | Aligned. UI labels use the brief titles. |
| `UserStatus` = `pending` / `active` / `suspended` / `restricted` | `pending_verification` / `active` / `restricted` / `suspended` / `closed` | Map `pending` -> `pending_verification`; add `closed`. |
| `KycStatus` + `Profile.kycStatus` | No KYC in MVP | Remove from MVP data path or reserve later; do not render KYC badges as if verified. |
| `MachineStatus` = `active` / `inactive` / `maintenance` | `draft` / `active` / `inactive` / `maintenance` / `retired` | Extend TS with `draft`, `retired`. Availability is computed from `capacity_ths - rented_ths`; there is no stored `available` / `fully_rented` status. TS `availableCapacity` maps to that difference. |
| `ContractStatus` = `active` / `pending` / `completed` / `expired` / `cancelled` / `suspended` | Same six values | Aligned. |
| `TransactionType` = `deposit` / `withdrawal` / `mining_reward` / `rental` / `refund` / `fee` / `adjustment` | `ledger_entry_type`: `deposit` / `withdrawal` / `withdrawal_reversal` / `contract_purchase` / `contract_refund` / `mining_earning` / `fee` / `adjustment` / `bonus` | Rename: `mining_reward` -> `mining_earning`, `rental` -> `contract_purchase`, `refund` -> `contract_refund`; add `withdrawal_reversal`, `bonus`. |
| `TransactionStatus` = `completed` / `pending` / `processing` / `failed` / `rejected` | Ledger entries are always posted; pending/failed states come from `deposits` and `withdrawals` | Do not store a transaction status. The Transactions page merges posted ledger rows with pending deposit/withdrawal rows. |
| `DepositStatus` | `pending` / `processing` / `confirmed` / `failed` / `rejected` | Aligned. |
| `WithdrawalStatus` = `pending` / `verification_required` / `processing` / `completed` / `rejected` | Adds `approved` and `cancelled` | Extend TS. `paid` is the action name; the stored status is `completed`. |
| `NotificationType` | `deposit` / `withdrawal` / `mining` / `contract` / `security` / `announcement` / `system` / `support` | Add `support`. |
| `TicketPriority` = `low` / `medium` / `high` / `urgent` | Same | Aligned. |
| `TicketStatus` = `open` / `pending` / `resolved` / `closed` | `open` / `awaiting_customer` / `awaiting_staff` / `resolved` / `closed` | Replace `pending` with the two awaiting states; UI can label both "Pending". |
| `Wallet.assets[]` per-coin balances with `locked` | USD ledger: `available_balance_usd`, `pending_balance_usd`; no per-coin wallets and no locked bucket in MVP | Refactor `Wallet` to USD totals. Coin amounts belong to deposit/withdrawal/accrual records, not to wallets. |
| `Contract.accumulatedCoin`, `lockedRemaining`, `payoutFrequency`, `serviceFee` | `accrued_total_usd`; purchase debits the wallet (no locked principal); accrual fee is `fee_rate` per period; no payout-frequency field | Refactor Contract. Coin-denominated accumulation is illustrative only if shown. |
| `Profile.referralCode` (single string) | `referral_codes` table (1:N per admin) | Adapter exposes the primary active code; do not store a code on profiles. |
| `Profile.twoFactorEnabled`, `adminNote` | Not in schema | Remove from MVP types or add via a later decision; 2FA and internal admin notes are out of scope. |
| `MiningRecord` (per-day coin amount) | `mining_accruals` (per period, USD gross/fee/net, uptime) | Map to accrual rows; coin estimates are derived display values only. |
| `CoinSymbol` includes `USD` and coins outside the deposit list | `crypto_asset` enum excludes `USD` | Treat `USD` as wallet currency only; validate coin values against `crypto_asset` at the adapter boundary. |

---

## 21. Implementation notes (2026-12-20)

The runnable SQL lives in [`supabase/`](../supabase/README.md): 16 migrations (`20261220000100` through `20261220001600`), `config.toml`, `seed.sql` (local seed hook) and `tests/rls.sql` (pgTAP). The schema covers 22 tables, 3 `security_invoker` views and 4 storage buckets. Where the implementation differs from the spec above, this section is authoritative.

### a. Migration numbering

Section 16's suggested order was consolidated when the files were authored:

| Authored migration | Contents | Relation to section 16 |
|---|---|---|
| `20261220001200_rls.sql` | Table/column grants, `enable row level security`, policies per table, execute grants | Combines section 16 items 12 (`_views`), 13 (`_grants`) and 14 (`_rls`). |
| `20261220001300_storage.sql` | 4 buckets and `storage.objects` policies, wrapped in a `do` block guarded on the `storage` schema existing | Section 16 item 15 (moved before views). |
| `20261220001400_admin_rpcs.sql` | Extra console RPCs (see (e)) and `audit_action` value `'adjust'` | New; not in section 16. |
| `20261220001500_views.sql` | `v_customer_summary`, `v_contract_performance`, `v_admin_finance_daily`, all `security_invoker = true` | The views listed as `01200_views.sql` in section 16. |
| `20261220001600_seed_reference.sql` | 23 permissions, default role-permission matrix, system settings with `DEMO-*` placeholders, hourly `pg_cron` accrual schedule | Section 16 item 16. |

`supabase/seed.sql` is a local-only verification hook; reference data is seeded by migration `01600` so hosted `supabase db push` deployments receive it too, and re-running the migration never overwrites operator edits.

### b. Ledger primitives are `app_private`, not `public`

`post_ledger_entry` and `post_ledger_transfer` are defined in `app_private` (not `public`). `20261220001200_rls.sql` revokes all `app_private` function execution from `public`, `anon` and `authenticated`, grants all of them to `service_role`, and re-grants only helper predicates (`current_app_role`, `is_super_admin`, `is_staff`, `has_permission`, `manages_customer`, `can_access_customer`, `next_ticket_number`) to `authenticated`. Ledger writes are therefore reachable only through `security definer` RPCs or the service role, never directly by authenticated clients.

### c. `audit_logs` and `security_events` are read-only to API roles

Neither table has an `authenticated` (or `anon`) INSERT grant; the `_read` policies are the only policies on them. Rows are written only through `security definer` RPCs and triggers (`app_private.write_audit`, `app_private.audit_row`, `public.record_security_event`). All other append-only rules (no UPDATE/DELETE grants, `block_mutation` triggers) match sections 8 and 10.

### d. Permission keys use the application spelling

Policies, helpers and RPCs check the `PERMISSIONS` keys from `lib/constants.ts` (`machines.view`, `machines.manage`, `support.view`, `support.manage`, `logs.view`, `audit.view`, `security.view`, `finance.view`, `finance.adjust`, `settings.view`, `settings.manage`, etc.), not the section 8.3 shorthand. The full mapping (`machines.read/write` -> `machines.view/manage`, `tickets.read/reply` -> `support.view/manage`, `activity.read` -> `logs.view`, `reports.read` -> `finance.view`, `audit.read` -> `audit.view`, `security.read` -> `security.view`, `settings.read` -> `settings.view`, `admins.read` -> `admins.manage`, and others) is recorded in the header of `20261220001200_rls.sql`. Migration `01600` seeds the same 23 keys and the same default matrix as `DEFAULT_ROLE_PERMISSIONS`.

### e. Additional RPCs and schema tweaks (`20261220001400_admin_rpcs.sql`)

- `public.post_adjustment(p_customer_id uuid, p_amount_usd numeric, p_reason text)` - requires `super_admin` or `finance.adjust`; posts a ledger `adjustment` entry and writes an audit row with action `'adjust'`.
- `public.update_setting(p_key text, p_value jsonb)` - requires `super_admin` or `settings.manage`; updates `system_settings` and audits `settings_change`.
- `public.set_role_permission(p_role app_role, p_permission_key text, p_enabled boolean)` - requires `super_admin` or `roles.manage`; rejects `p_role = 'super_admin'` with `SUPER_ADMIN_LOCKED`.
- `public.create_support_ticket(p_subject text, p_category text default 'general', p_priority ticket_priority default 'medium', p_body text default '')`
- `public.reply_ticket(p_ticket_id uuid, p_body text, p_is_internal boolean default false)`
- `audit_action` enum gains the value `'adjust'`.
- `support_tickets.ticket_number` gets a default from `app_private.next_ticket_number()` (set in `01200`), backed by `support_ticket_number_seq`.

### f. Activity events: customer own-read policy

`activity_events` has a generalized `activity_events_own_read` policy so a customer can read rows where `user_id = auth.uid()`, alongside the staff/book-scoped read policy and the existing authenticated insert policy.

### g. pgTAP suite

`supabase/tests/rls.sql` checks RLS coverage on every public table, privilege grants (including anon denial on `profiles` and `audit_logs`), helper-function hardening, append-only triggers, referral enrollment and two-admin book isolation. It runs inside a single transaction, uses the PostgREST `request.jwt.claims` mechanism (not real signed JWTs), and rolls back. Run it with `supabase test db`.

### h. Execution status and app wiring

The migrations, config, seed and pgTAP suite are **authored but NOT yet executed** against any Postgres: Docker is unavailable on the build machine, local Postgres 19 requires an unknown password, and no hosted Supabase project credentials exist. Run `supabase db reset` (or `supabase db push`) and `supabase test db` before production use. To bootstrap the first super admin on a fresh project, create the auth user with `raw_app_meta_data = {"account_type":"staff","role":"super_admin"}` as described in `supabase/README.md`.

The application currently runs end to end on the in-memory demo backend (`lib/demo/*`, used when Supabase env is missing or `DEMO_MODE=true`) with seeded demo accounts. Supabase-mode session lookup and Supabase Auth calls exist in `lib/auth.ts` and `lib/actions/auth.ts`, but the Supabase-mode branches of the admin/customer server actions in `lib/actions/*.ts` return guidance messages and are **not yet wired to the SQL RPCs** listed in sections 9 and above.

