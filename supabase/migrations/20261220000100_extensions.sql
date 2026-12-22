-- 20261220000100_extensions.sql
-- Extensions, schemas and schema-level grants.
-- Source of truth: docs/ARCHITECTURE.md sections 2, 5.1, 16.

create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- pg_cron may not be available on every local or hosted setup. Enable from the
-- Supabase dashboard (Integrations > Cron) when the guarded create fails.
do $$
begin
  create extension if not exists pg_cron with schema extensions;
exception
  when others then
    raise notice 'pg_cron not enabled (%): schedule accrue_all_contracts() from the dashboard instead.', sqlerrm;
end
$$;

create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;
grant usage on schema app_private to service_role;

-- Public schema usage baseline (Supabase grants this by default, assert it).
grant usage on schema public to anon, authenticated, service_role;
