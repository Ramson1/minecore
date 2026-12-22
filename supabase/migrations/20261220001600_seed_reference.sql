-- 20261220001600_seed_reference.sql
-- Reference data: permissions, default role-permission matrix, system settings
-- and the hourly accrual cron job. Idempotent: safe to re-run, never overwrites
-- rows that an operator has already edited (on conflict do nothing).
--
-- Default role matrix mirrors DEFAULT_ROLE_PERMISSIONS in lib/constants.ts.
-- Source: docs/ARCHITECTURE.md sections 5.19-5.21, 9.3, 16, 17.
-- No real users, no real bank details, placeholder deposit addresses only.

/* ------------------------------------------------------------------ */
/* Permissions                                                         */
/* ------------------------------------------------------------------ */

insert into public.permissions (key, label, description, category, sort_order) values
  ('customers.view', 'View customers', 'See customers registered under own referral book.', 'Customers', 10),
  ('customers.manage', 'Manage customers', 'Suspend, reactivate and restrict customer accounts.', 'Customers', 20),
  ('machines.view', 'View machines', 'See the mining fleet and availability.', 'Mining', 30),
  ('machines.manage', 'Manage machines', 'Create, edit, activate and deactivate mining machines.', 'Mining', 40),
  ('contracts.view', 'View contracts', 'View rental contracts and performance.', 'Mining', 50),
  ('contracts.manage', 'Manage contracts', 'Suspend, cancel or adjust contracts.', 'Mining', 60),
  ('operations.view', 'View operations', 'Access mining operations, pool and maintenance data.', 'Mining', 70),
  ('deposits.view', 'View deposits', 'Inspect crypto and bank deposit requests.', 'Finance', 80),
  ('deposits.manage', 'Verify deposits', 'Confirm, reject or flag deposits.', 'Finance', 90),
  ('withdrawals.view', 'View withdrawals', 'Inspect withdrawal requests and destinations.', 'Finance', 100),
  ('withdrawals.manage', 'Approve withdrawals', 'Approve, process, reject and record payouts.', 'Finance', 110),
  ('finance.view', 'View financial reports', 'View revenue, liabilities and financial exports.', 'Finance', 120),
  ('finance.adjust', 'Post adjustments', 'Post manual financial adjustments.', 'Finance', 130),
  ('support.view', 'View support tickets', 'Read customer support conversations.', 'Support', 140),
  ('support.manage', 'Manage support tickets', 'Reply, prioritise and resolve tickets.', 'Support', 150),
  ('notifications.send', 'Send announcements', 'Send in-app notifications to customers.', 'Governance', 160),
  ('logs.view', 'View activity logs', 'Inspect customer and system activity logs.', 'Governance', 170),
  ('audit.view', 'View audit trail', 'Inspect the append-only administrator audit trail.', 'Governance', 180),
  ('security.view', 'View security monitoring', 'See failed logins, sessions and system status.', 'Governance', 190),
  ('admins.manage', 'Manage admin users', 'Appoint, suspend and edit administrator accounts.', 'Administration', 200),
  ('roles.manage', 'Manage roles & permissions', 'Edit role permission matrices.', 'Administration', 210),
  ('settings.view', 'View system settings', 'View platform configuration.', 'Administration', 220),
  ('settings.manage', 'Manage system settings', 'Change platform, payment, fee and security settings.', 'Administration', 230)
on conflict (key) do nothing;

/* ------------------------------------------------------------------ */
/* Role permission matrix                                              */
/* ------------------------------------------------------------------ */

insert into public.role_permissions (role, permission_key)
select 'super_admin'::public.app_role, key from public.permissions
on conflict (role, permission_key) do nothing;

insert into public.role_permissions (role, permission_key)
select 'finance_admin'::public.app_role, key from public.permissions
where key in (
  'customers.view', 'contracts.view', 'deposits.view', 'deposits.manage',
  'withdrawals.view', 'withdrawals.manage', 'finance.view', 'finance.adjust',
  'logs.view', 'audit.view', 'security.view', 'notifications.send'
)
on conflict (role, permission_key) do nothing;

insert into public.role_permissions (role, permission_key)
select 'operations_admin'::public.app_role, key from public.permissions
where key in (
  'customers.view', 'customers.manage', 'machines.view', 'machines.manage',
  'contracts.view', 'contracts.manage', 'operations.view', 'logs.view',
  'support.view', 'support.manage', 'notifications.send'
)
on conflict (role, permission_key) do nothing;

insert into public.role_permissions (role, permission_key)
select 'support'::public.app_role, key from public.permissions
where key in (
  'customers.view', 'contracts.view', 'deposits.view', 'withdrawals.view',
  'support.view', 'support.manage', 'logs.view'
)
on conflict (role, permission_key) do nothing;

insert into public.role_permissions (role, permission_key)
select 'compliance'::public.app_role, key from public.permissions
where key in (
  'customers.view', 'customers.manage', 'contracts.view', 'deposits.view',
  'withdrawals.view', 'withdrawals.manage', 'finance.view', 'logs.view',
  'audit.view', 'security.view'
)
on conflict (role, permission_key) do nothing;

insert into public.role_permissions (role, permission_key)
select 'analyst'::public.app_role, key from public.permissions
where key in (
  'customers.view', 'machines.view', 'contracts.view', 'operations.view',
  'deposits.view', 'withdrawals.view', 'finance.view', 'logs.view',
  'audit.view', 'security.view'
)
on conflict (role, permission_key) do nothing;

/* ------------------------------------------------------------------ */
/* System settings                                                     */
/* ------------------------------------------------------------------ */

insert into public.system_settings (key, value, description, is_public) values
  ('platform.name', '"MineCore"'::jsonb, 'Public platform name.', true),
  ('platform.support_email', '"support@minecore.io"'::jsonb, 'Public support email address.', true),
  ('platform.min_deposit_usd', '100'::jsonb, 'Minimum confirmed deposit in USD.', true),
  ('platform.min_withdrawal_usd', '50'::jsonb, 'Minimum withdrawal request in USD.', true),
  ('platform.withdrawal_fee_usd', '10'::jsonb, 'Flat withdrawal fee in USD.', true),
  ('platform.default_fee_rate', '0.10'::jsonb, 'Platform fee rate applied to contract output.', false),
  ('platform.registration_open', 'true'::jsonb, 'Whether new customer registration is open.', true),
  ('platform.maintenance_mode', 'false'::jsonb, 'Public maintenance banner flag.', true),
  ('platform.accrual_enabled', 'true'::jsonb, 'Gate for the hourly accrual job.', false),
  ('platform.demo_mode', 'true'::jsonb, 'Demo mode flag for local environments.', false),
  ('platform.risk_disclosure_version', '"2026-01"'::jsonb, 'Version of the Mining Risk Disclosure accepted at signup.', true),
  ('platform.refund_policy', '{"enabled": true, "mode": "pro_rata"}'::jsonb, 'Pro-rata refund policy for staff-cancelled contracts.', false),
  (
    'payment.deposit_instructions',
    jsonb_build_object(
      'crypto', jsonb_build_array(
        jsonb_build_object('asset', 'BTC', 'network', 'Bitcoin', 'address', 'DEMO-BTC-ADDRESS', 'min_confirmations', 2),
        jsonb_build_object('asset', 'USDT', 'network', 'TRC-20', 'address', 'DEMO-USDT-TRC20-ADDRESS', 'min_confirmations', 6),
        jsonb_build_object('asset', 'USDC', 'network', 'ERC-20', 'address', 'DEMO-USDC-ERC20-ADDRESS', 'min_confirmations', 6),
        jsonb_build_object('asset', 'ETH', 'network', 'ERC-20', 'address', 'DEMO-ETH-ADDRESS', 'min_confirmations', 6),
        jsonb_build_object('asset', 'LTC', 'network', 'Litecoin', 'address', 'DEMO-LTC-ADDRESS', 'min_confirmations', 3),
        jsonb_build_object('asset', 'BNB', 'network', 'BEP-20', 'address', 'DEMO-BNB-BEP20-ADDRESS', 'min_confirmations', 10),
        jsonb_build_object('asset', 'KAS', 'network', 'Kaspa', 'address', 'DEMO-KAS-ADDRESS', 'min_confirmations', 12)
      ),
      'bank', jsonb_build_object(
        'bank_name', 'DEMO BANK', 'account_name', 'DEMO ACCOUNT NAME',
        'account_number', 'DEMO-BANK-ACCOUNT', 'reference_prefix', 'MCB'
      ),
      'note', 'Placeholder instructions. Replace every DEMO value before accepting real deposits.'
    ),
    'Deposit instructions served only through get_payment_instructions().',
    false
  )
on conflict (key) do nothing;

/* ------------------------------------------------------------------ */
/* Hourly accrual schedule (pg_cron)                                   */
/* ------------------------------------------------------------------ */

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and to_regclass('cron.job') is not null then
    if not exists (select 1 from cron.job where jobname = 'minecore-accrue-hourly') then
      perform cron.schedule(
        'minecore-accrue-hourly',
        '0 * * * *',
        'select public.accrue_all_contracts()'
      );
    end if;
  else
    raise notice 'pg_cron unavailable - schedule public.accrue_all_contracts() from the Supabase dashboard or an external scheduler';
  end if;
exception
  when others then
    raise notice 'cron schedule skipped: %', sqlerrm;
end;
$$;
