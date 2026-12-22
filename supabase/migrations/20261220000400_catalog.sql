-- 20261220000400_catalog.sql
-- mining_machines, maintenance_windows. Source: docs/ARCHITECTURE.md 5.4-5.5.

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
