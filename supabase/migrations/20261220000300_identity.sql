-- 20261220000300_identity.sql
-- profiles, referral_codes, admin_invites. Source: docs/ARCHITECTURE.md 5.1-5.3.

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
  -- App codes are dash-separated (e.g. MC-GOLD-4821): uppercase A-Z, 0-9 and
  -- dashes, 4-20 characters, starting with an alphanumeric.
  constraint referral_codes_code_format check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9-]{3,19}$'),
  constraint referral_codes_uses_within_max check (max_uses is null or uses_count <= max_uses)
);

create index referral_codes_admin_idx on public.referral_codes (admin_id, status);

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
