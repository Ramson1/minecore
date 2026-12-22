-- supabase/tests/rls.sql
-- pgTAP checks for the MineCore database: RLS coverage, privilege grants,
-- helper-function hardening, append-only triggers, referral enrollment and
-- two-admin book isolation.
--
-- Run against a local Supabase stack:
--   supabase test db
-- Everything runs inside one transaction and rolls back, so no fixtures remain.
-- (Requires auth.users with the standard Supabase columns; uses the same
-- request.jwt.claims mechanism as PostgREST, not real signed JWTs.)

begin;

create extension if not exists pgtap with schema extensions;

set local search_path = extensions, public, auth, pg_temp;

select no_plan();

/* ------------------------------------------------------------------ */
/* 1. Structural checks                                                */
/* ------------------------------------------------------------------ */

select ok(
  (
    select count(*) from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  ) = 0,
  'RLS is enabled on every public table'
);

select ok(
  (
    select count(*) from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
      and not exists (
        select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = c.relname
      )
  ) = 0,
  'every RLS-enabled public table has at least one policy'
);

select ok(
  (
    select count(*) from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app_private'
      and p.prosecdef
      and not exists (
        select 1 from unnest(coalesce(p.proconfig, array[]::text[])) cfg
        where cfg like 'search_path=%'
      )
  ) = 0,
  'every app_private security definer function pins search_path'
);

select ok(
  (
    select count(*) from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1 from unnest(coalesce(p.proconfig, array[]::text[])) cfg
        where cfg like 'search_path=%'
      )
  ) = 0,
  'every public security definer function pins search_path'
);

select ok(
  not exists (
    select 1 from pg_namespace where nspname = 'app_private'
  ) or not has_schema_privilege('authenticated', 'app_private', 'USAGE'),
  'authenticated has no USAGE on app_private'
);

select ok(
  exists (select 1 from pg_trigger where tgname = 'audit_logs_no_update' and not tgisinternal),
  'audit_logs has the append-only trigger'
);

select ok(
  exists (select 1 from pg_trigger where tgname = 'ledger_entries_no_update' and not tgisinternal),
  'ledger_entries has the append-only trigger'
);

select ok(
  (
    select count(*) from pg_views v
    join pg_class c on c.relname = v.viewname
    join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
    where v.schemaname = 'public'
      and v.viewname in ('v_customer_summary', 'v_contract_performance', 'v_admin_finance_daily')
      and c.reloptions @> array['security_invoker=true']
  ) = 3,
  'reporting views use security_invoker'
);

/* ------------------------------------------------------------------ */
/* 2. Grants                                                           */
/* ------------------------------------------------------------------ */

select ok(
  not has_table_privilege('authenticated', 'public.wallets', 'INSERT')
  and not has_table_privilege('authenticated', 'public.wallets', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.wallets', 'DELETE'),
  'authenticated cannot write wallets directly'
);

select ok(
  not has_table_privilege('authenticated', 'public.ledger_entries', 'INSERT')
  and not has_table_privilege('authenticated', 'public.ledger_entries', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.ledger_entries', 'DELETE'),
  'authenticated cannot write ledger_entries directly'
);

select ok(
  not has_table_privilege('authenticated', 'public.mining_contracts', 'INSERT')
  and not has_table_privilege('authenticated', 'public.mining_contracts', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.deposits', 'INSERT')
  and not has_table_privilege('authenticated', 'public.withdrawals', 'INSERT')
  and not has_table_privilege('authenticated', 'public.mining_accruals', 'INSERT'),
  'authenticated cannot write contracts, accruals, deposits or withdrawals directly'
);

select ok(
  not has_table_privilege('authenticated', 'public.audit_logs', 'INSERT')
  and not has_table_privilege('authenticated', 'public.audit_logs', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.audit_logs', 'DELETE')
  and not has_table_privilege('authenticated', 'public.security_events', 'INSERT'),
  'authenticated cannot write audit_logs or security_events directly'
);

select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
  or not has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE'),
  'authenticated cannot update profiles.role'
);

select ok(
  not has_table_privilege('anon', 'public.profiles', 'SELECT')
  and not has_table_privilege('anon', 'public.wallets', 'SELECT')
  and not has_table_privilege('anon', 'public.deposits', 'SELECT')
  and not has_table_privilege('anon', 'public.audit_logs', 'SELECT'),
  'anon cannot read identity or financial tables'
);

select ok(
  has_table_privilege('anon', 'public.mining_machines', 'SELECT')
  and has_table_privilege('anon', 'public.contact_messages', 'INSERT'),
  'anon can read machines and submit contact messages'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'app_private.post_ledger_entry(uuid, public.ledger_bucket, numeric, public.ledger_entry_type, text, uuid, text, text, uuid, uuid)',
    'EXECUTE'
  )
  and not has_function_privilege(
    'authenticated',
    'app_private.post_ledger_transfer(uuid, public.ledger_bucket, public.ledger_bucket, numeric, public.ledger_entry_type, text, uuid, text, text, uuid)',
    'EXECUTE'
  ),
  'ledger primitives are not executable by authenticated'
);

select ok(
  not has_function_privilege('authenticated', 'public.accrue_all_contracts(timestamptz)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.accrue_all_contracts(timestamptz)', 'EXECUTE'),
  'accrue_all_contracts is service-role only'
);

select ok(
  has_function_privilege('authenticated', 'public.purchase_contract(uuid, numeric, integer, text)', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.request_withdrawal(public.payment_method, numeric, jsonb, uuid)', 'EXECUTE'),
  'customer money RPCs are executable by authenticated'
);

select ok(
  has_function_privilege('anon', 'public.validate_referral_code(text)', 'EXECUTE')
  and has_function_privilege('anon', 'public.record_security_event(public.security_event_type, extensions.citext, jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.purchase_contract(uuid, numeric, integer, text)', 'EXECUTE'),
  'anon may validate referral codes and record security events only'
);

select ok(
  has_function_privilege('authenticated', 'app_private.has_permission(text)', 'EXECUTE')
  and has_function_privilege('authenticated', 'app_private.can_access_customer(uuid)', 'EXECUTE'),
  'RLS helper functions are executable by authenticated'
);

select is(
  (select count(*) from public.permissions),
  23,
  '23 permission rows are seeded'
);

select ok(
  (
    select bool_and(
      exists (
        select 1 from public.role_permissions rp
        where rp.role = 'super_admin' and rp.permission_key = p.key
      )
    )
    from public.permissions p
  ),
  'super_admin holds every permission'
);

/* ------------------------------------------------------------------ */
/* 3. Behavioral checks: enrollment and two-admin book isolation       */
/* ------------------------------------------------------------------ */

-- Fixture ids (constant UUIDs scoped to this rolled-back transaction).
--   staff A 11111111-1111-1111-1111-111111111111  (operations_admin)
--   staff B 22222222-2222-2222-2222-222222222222  (operations_admin)
--   cust  A 33333333-3333-3333-3333-333333333333  (book A)
--   cust  B 44444444-4444-4444-4444-444444444444  (book B)

select throws_ok(
  $$
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data
    ) values (
      '55555555-5555-5555-5555-555555555555',
      '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated', 'no-ref@test.local',
      crypt('TestPass#2026', gen_salt('bf')), now(), now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"No Referral"}'
    )
  $$,
  'P0001',
  'REFERRAL_CODE_REQUIRED',
  'customer signup without a referral code is rejected'
);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data
) values
  (
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'staff-a@test.local',
    crypt('TestPass#2026', gen_salt('bf')), now(), now(), now(),
    '{"provider":"email","providers":["email"],"account_type":"staff","role":"operations_admin"}',
    '{"full_name":"Staff A"}'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'staff-b@test.local',
    crypt('TestPass#2026', gen_salt('bf')), now(), now(), now(),
    '{"provider":"email","providers":["email"],"account_type":"staff","role":"operations_admin"}',
    '{"full_name":"Staff B"}'
  );

select is(
  (select role::text from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'operations_admin',
  'staff signup creates an active staff profile from app metadata'
);

insert into public.referral_codes (admin_id, code, label) values
  ('11111111-1111-1111-1111-111111111111', 'MC-TEST-AA', 'Book A'),
  ('22222222-2222-2222-2222-222222222222', 'MC-TEST-BB', 'Book B');

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data
) values
  (
    '33333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'cust-a@test.local',
    crypt('TestPass#2026', gen_salt('bf')), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Cust A","referral_code":"mc-test-aa"}'
  ),
  (
    '44444444-4444-4444-4444-444444444444',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'cust-b@test.local',
    crypt('TestPass#2026', gen_salt('bf')), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Cust B","referral_code":"MC-TEST-BB"}'
  );

select is(
  (select admin_id from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'customer A is enrolled under staff A from the referral code'
);

select is(
  (select count(*) from public.wallets where customer_id = '33333333-3333-3333-3333-333333333333'),
  1::bigint,
  'signup trigger creates a wallet for the customer'
);

select is(
  (select uses_count from public.referral_codes where code = 'MC-TEST-AA'),
  1,
  'referral code uses_count increments on signup'
);

select is(
  (select status::text from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  'pending_verification',
  'new customer starts pending email verification'
);

-- Seed one deposit per book as the table owner (definer test fixture).
insert into public.deposits (reference, customer_id, admin_id, method, asset, amount_usd)
values
  ('DEP-TEST-0001', '33333333-3333-3333-3333-333333333333',
   '11111111-1111-1111-1111-111111111111', 'crypto', 'USDT', 500),
  ('DEP-TEST-0002', '44444444-4444-4444-4444-444444444444',
   '22222222-2222-2222-2222-222222222222', 'crypto', 'USDT', 900);

/* ---- Staff A perspective ---- */

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  1::bigint,
  'staff A can read own customer profile'
);

select is(
  (select count(*) from public.profiles where id = '44444444-4444-4444-4444-444444444444'),
  0::bigint,
  'staff A cannot read staff B customer profile'
);

select is(
  (select count(*) from public.deposits),
  1::bigint,
  'staff A sees only deposits in own book'
);

select is(
  (select reference from public.deposits limit 1),
  'DEP-TEST-0001',
  'staff A sees own book deposit reference'
);

select is(
  (select count(*) from public.wallets where customer_id = '44444444-4444-4444-4444-444444444444'),
  0::bigint,
  'staff A cannot read staff B customer wallet'
);

select is(
  (select count(*) from public.audit_logs),
  0::bigint,
  'operations_admin has no audit.view so audit_logs returns zero rows'
);

select throws_ok(
  $$ update public.profiles set admin_id = '22222222-2222-2222-2222-222222222222'
     where id = '33333333-3333-3333-3333-333333333333' $$,
  '42501',
  null,
  'staff A cannot move a customer to another book'
);

-- Customer A perspective.
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.profiles),
  1::bigint,
  'customer sees only their own profile'
);

select is(
  (select count(*) from public.wallets),
  1::bigint,
  'customer sees only their own wallet'
);

select is(
  (select count(*) from public.deposits),
  1::bigint,
  'customer sees only their own deposits'
);

select throws_ok(
  $$ update public.profiles set role = 'super_admin'
     where id = '33333333-3333-3333-3333-333333333333' $$,
  '42501',
  null,
  'customer cannot self-promote to super_admin'
);

select throws_ok(
  $$ insert into public.wallets (customer_id)
     values ('33333333-3333-3333-3333-333333333333') $$,
  '42501',
  null,
  'customer cannot insert wallet rows directly'
);

select throws_ok(
  $$ insert into public.ledger_entries (
       customer_id, admin_id, wallet_id, bucket, amount_usd,
       balance_after_usd, entry_type, description
     )
     select customer_id, admin_id, id, 'available', 100000, 100000, 'adjustment', 'self credit'
     from public.wallets $$,
  '42501',
  null,
  'customer cannot post ledger entries directly'
);

select throws_ok(
  $$ insert into public.audit_logs (action, entity_table)
     values ('create', 'profiles') $$,
  '42501',
  null,
  'authenticated cannot insert audit_logs directly'
);

/* ---- Staff B perspective ---- */

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  0::bigint,
  'staff B cannot read staff A customer profile'
);

select is(
  (select reference from public.deposits limit 1),
  'DEP-TEST-0002',
  'staff B sees only own book deposit'
);

/* ---- Anon perspective ---- */

reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;

select throws_ok(
  $$ select * from public.profiles $$,
  '42501',
  null,
  'anon cannot select profiles'
);

select throws_ok(
  $$ select count(*) from public.audit_logs $$,
  '42501',
  null,
  'anon cannot read audit_logs'
);

reset role;

select * from finish();

rollback;
