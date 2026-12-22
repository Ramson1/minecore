-- 20261220000600_requests.sql
-- deposits, withdrawals, payout_methods. Source: docs/ARCHITECTURE.md 5.10-5.12.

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
