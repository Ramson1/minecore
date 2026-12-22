-- 20261220000800_governance.sql
-- permissions, role_permissions, system_settings, activity_events,
-- security_events, audit_logs. Source: docs/ARCHITECTURE.md 5.16-5.21.

create table public.permissions (
  key text primary key,
  label text not null,
  description text not null default '',
  category text not null,
  sort_order integer not null default 0
);

create table public.role_permissions (
  role public.app_role not null,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role, permission_key)
);

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  description text not null default '',
  is_public boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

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
