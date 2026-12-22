-- 20261220000500_finance_core.sql
-- wallets, ledger_entries, mining_contracts, mining_accruals.
-- Source: docs/ARCHITECTURE.md 5.6-5.9.

create sequence public.mining_contract_number_seq start 1;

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
create index mining_accruals_admin_idx
  on public.mining_accruals (admin_id, period_end desc);
