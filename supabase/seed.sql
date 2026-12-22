-- MineCore local seed (supabase db reset / supabase start).
--
-- Reference data (permissions, the default role-permission matrix, system
-- settings, the hourly pg_cron accrual schedule) is applied by the migration
-- `20261220001600_seed_reference.sql`, so hosted `supabase db push` deployments
-- get it too. Re-running that migration does not overwrite operator edits.
--
-- This file intentionally contains no auth users, credentials, bank details or
-- real addresses. Demo content lives in the application's in-memory store
-- (`lib/demo/seed.ts`, used when DEMO_MODE=true or Supabase env vars are
-- absent); the Supabase-mode app starts with an empty customer base.
--
-- To promote your first super admin on a fresh Supabase project:
--   1. Create the user in Dashboard > Authentication > Users (or invite via
--      the Auth API) with raw_app_meta_data:
--        {"account_type":"staff","role":"super_admin"}
--      The `on_auth_user_created` trigger inserts the staff profile.
--   2. Sign in at /login. Create referral codes for admins from
--      /admin/users and /admin/customers.
--
-- Placeholder deposit instructions are seeded in `payment.deposit_instructions`
-- (every value is prefixed DEMO-). Replace them from /admin/settings before
-- accepting real deposits.

-- Local-only convenience: confirm reference rows were seeded.
do $$
declare
  v_permissions integer;
  v_settings integer;
begin
  select count(*) into v_permissions from public.permissions;
  select count(*) into v_settings from public.system_settings;
  raise notice 'MineCore reference seed: % permissions, % settings rows.', v_permissions, v_settings;
  if v_permissions < 23 or v_settings < 12 then
    raise exception 'Reference seed incomplete - run supabase db reset';
  end if;
end;
$$;
