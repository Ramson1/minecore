-- 20261220000700_comms.sql
-- notifications, support_tickets, ticket_messages, contact_messages.
-- Source: docs/ARCHITECTURE.md 5.13-5.15, 5.22.

create sequence public.support_ticket_number_seq start 1;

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
