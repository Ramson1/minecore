-- 20261220001100_rpcs.sql
-- Workflow RPCs and auth triggers. Source: docs/ARCHITECTURE.md sections 9-10.
-- Ledger primitives are defined in app_private and granted only to
-- service_role / other definer functions: authenticated users must never be
-- able to call a function that posts arbitrary ledger entries directly.

/* ================================================================== */
/* 9.1 Auth / enrollment                                               */
/* ================================================================== */

create or replace function public.validate_referral_code(p_code text)
returns table (valid boolean, admin_name text, code text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_admin_name text;
  v_found text;
begin
  if v_code = '' then
    return query select false, null::text, null::text;
    return;
  end if;

  select p.full_name, rc.code into v_admin_name, v_found
  from public.referral_codes rc
  join public.profiles p on p.id = rc.admin_id
  where rc.code = v_code
    and rc.status = 'active'
    and (rc.max_uses is null or rc.uses_count < rc.max_uses)
    and p.status = 'active'
    and p.role <> 'customer'
  limit 1;

  if v_found is null then
    return query select false, null::text, v_code;
  else
    return query select true, v_admin_name, v_found;
  end if;
end;
$$;

create or replace function public.create_referral_code(
  p_admin_id uuid,
  p_label text default null,
  p_max_uses integer default null
)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_try integer := 0;
  v_len integer := length(v_alphabet);
  v_admin_role public.app_role;
begin
  if not (app_private.is_super_admin() or app_private.has_permission('admins.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select role into v_admin_role from public.profiles where id = p_admin_id and status = 'active';
  if v_admin_role is null or v_admin_role = 'customer' then
    raise exception 'ADMIN_NOT_FOUND' using errcode = 'P0001';
  end if;

  loop
    v_try := v_try + 1;
    v_code := 'MC-';
    for i in 1..6 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * v_len)::int, 1);
    end loop;
    exit when not exists (select 1 from public.referral_codes where code = v_code);
    if v_try > 25 then
      raise exception 'REFERRAL_CODE_GENERATION_FAILED' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.referral_codes (admin_id, code, label, max_uses, created_by)
  values (p_admin_id, v_code, p_label, p_max_uses, (select auth.uid()));

  perform app_private.write_audit(
    (select auth.uid()), 'create', 'referral_codes', v_code, null,
    jsonb_build_object('admin_id', p_admin_id, 'code', v_code, 'label', p_label, 'max_uses', p_max_uses)
  );
  return v_code;
end;
$$;

create or replace function public.invite_admin(
  p_email extensions.citext,
  p_role public.app_role
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  if not (app_private.is_super_admin() or app_private.has_permission('admins.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_role = 'customer' then
    raise exception 'INVALID_STAFF_ROLE' using errcode = 'P0001';
  end if;
  if p_email is null or position('@' in p_email::text) < 2 then
    raise exception 'INVALID_EMAIL' using errcode = 'P0001';
  end if;

  insert into public.admin_invites (email, role, invited_by, token_hash)
  values (p_email, p_role, (select auth.uid()), encode(extensions.digest(v_token, 'sha256'), 'hex'))
  returning id into v_id;

  perform app_private.write_audit(
    (select auth.uid()), 'create', 'admin_invites', v_id::text, null,
    jsonb_build_object('email', p_email, 'role', p_role)
  );
  return v_id;
end;
$$;

create or replace function public.reassign_customer(
  p_customer_id uuid,
  p_new_admin_id uuid
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_old_admin uuid;
  v_new_role public.app_role;
  v_new_status public.user_status;
begin
  if not app_private.is_super_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select admin_id into v_old_admin from public.profiles
  where id = p_customer_id and role = 'customer' for update;
  if not found then
    raise exception 'CUSTOMER_NOT_FOUND' using errcode = 'P0001';
  end if;

  select role, status into v_new_role, v_new_status from public.profiles where id = p_new_admin_id;
  if v_new_role is null or v_new_role = 'customer' or v_new_status <> 'active' then
    raise exception 'TARGET_ADMIN_INVALID' using errcode = 'P0001';
  end if;

  if v_old_admin = p_new_admin_id then
    return;
  end if;

  update public.profiles set admin_id = p_new_admin_id where id = p_customer_id;

  -- ledger_entries and audit_logs are append-only: their admin_id is a
  -- historical snapshot and RLS scopes rows through can_access_customer().
  update public.mining_contracts set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.mining_accruals set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.deposits set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.withdrawals set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.notifications set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.support_tickets set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.payout_methods set admin_id = p_new_admin_id where customer_id = p_customer_id;
  update public.activity_events set admin_id = p_new_admin_id where customer_id = p_customer_id;

  perform app_private.write_audit(
    (select auth.uid()), 'reassign', 'profiles', p_customer_id::text,
    jsonb_build_object('admin_id', v_old_admin),
    jsonb_build_object('admin_id', p_new_admin_id)
  );
end;
$$;

create or replace function public.deactivate_admin(
  p_admin_id uuid,
  p_transfer_to uuid default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_customer record;
begin
  if not app_private.is_super_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_admin_id = (select auth.uid()) then
    raise exception 'CANNOT_DEACTIVATE_SELF' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.profiles where id = p_admin_id and role = 'customer') then
    raise exception 'NOT_AN_ADMIN' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.profiles where admin_id = p_admin_id and role = 'customer') then
    if p_transfer_to is null then
      raise exception 'ADMIN_HAS_CUSTOMERS' using errcode = 'P0001';
    end if;
    for v_customer in
      select id from public.profiles where admin_id = p_admin_id and role = 'customer'
    loop
      perform public.reassign_customer(v_customer.id, p_transfer_to);
    end loop;
  end if;

  update public.profiles set status = 'suspended' where id = p_admin_id;
  update public.admin_invites set status = 'revoked'
    where invited_by = p_admin_id and status = 'pending';

  perform app_private.write_audit(
    (select auth.uid()), 'status_change', 'profiles', p_admin_id::text,
    jsonb_build_object('status', 'active'),
    jsonb_build_object('status', 'suspended', 'transferred_to', p_transfer_to)
  );
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_account_type text := coalesce(new.raw_app_meta_data ->> 'account_type', 'customer');
  v_role text;
  v_app_role public.app_role;
  v_code text;
  v_rc record;
  v_name text := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
begin
  if v_account_type = 'staff' then
    v_role := coalesce(new.raw_app_meta_data ->> 'role', '');
    if v_role not in ('super_admin', 'finance_admin', 'operations_admin', 'support', 'compliance', 'analyst') then
      raise exception 'STAFF_ROLE_INVALID' using errcode = 'P0001';
    end if;
    v_app_role := v_role::public.app_role;

    insert into public.profiles (id, email, full_name, phone, role, status, admin_id)
    values (new.id, new.email, v_name, new.phone, v_app_role, 'active', null);
    return new;
  end if;

  v_code := upper(btrim(coalesce(new.raw_user_meta_data ->> 'referral_code', '')));
  if v_code = '' then
    raise exception 'REFERRAL_CODE_REQUIRED' using errcode = 'P0001';
  end if;

  select rc.id, rc.admin_id, rc.code into v_rc
  from public.referral_codes rc
  join public.profiles p on p.id = rc.admin_id
  where rc.code = v_code
    and rc.status = 'active'
    and (rc.max_uses is null or rc.uses_count < rc.max_uses)
    and p.status = 'active'
    and p.role <> 'customer'
  for update of rc;

  if not found then
    raise exception 'REFERRAL_CODE_INVALID' using errcode = 'P0001';
  end if;

  insert into public.profiles (
    id, email, full_name, phone, role, status, admin_id, referral_code_used
  ) values (
    new.id, new.email, v_name, new.phone, 'customer', 'pending_verification', v_rc.admin_id, v_rc.code
  );

  insert into public.wallets (customer_id) values (new.id);

  insert into public.notifications (customer_id, admin_id, type, title, body, link)
  values (
    new.id, v_rc.admin_id, 'system', 'Welcome to MineCore',
    'Confirm your email address to activate your account, then review estimated contract outputs and risk disclosures before renting.',
    '/verify-email'
  );

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values (new.id, new.id, v_rc.admin_id, 'account.created', jsonb_build_object('referral_code', v_rc.code));

  update public.referral_codes set uses_count = uses_count + 1 where id = v_rc.id;

  return new;
end;
$$;

create or replace function public.handle_user_confirmed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid;
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles
      set status = 'active'
      where id = new.id and status = 'pending_verification'
      returning admin_id into v_admin;

    if found then
      insert into public.activity_events (actor_id, customer_id, admin_id, event_type)
      values (new.id, new.id, v_admin, 'account.email_verified');
      insert into public.notifications (customer_id, admin_id, type, title, body, link)
      values (new.id, v_admin, 'system', 'Email confirmed',
        'Your account is active. You can now deposit funds and rent mining capacity.', '/dashboard');
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.handle_user_updated()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles
    set email = new.email,
        phone = coalesce(new.phone, phone)
    where id = new.id;
  return new;
end;
$$;

/* ================================================================== */
/* 9.2 Ledger (internal primitives)                                    */
/* ================================================================== */

create or replace function app_private.post_ledger_entry(
  p_customer_id uuid,
  p_bucket public.ledger_bucket,
  p_amount_usd numeric,
  p_entry_type public.ledger_entry_type,
  p_reference_type text,
  p_reference_id uuid,
  p_description text,
  p_idempotency_key text default null,
  p_entry_group uuid default null,
  p_created_by uuid default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_wallet public.wallets;
  v_admin uuid;
  v_existing uuid;
  v_balance numeric(18,6);
  v_id uuid;
begin
  if p_amount_usd is null or p_amount_usd = 0 then
    raise exception 'LEDGER_AMOUNT_ZERO' using errcode = 'P0001';
  end if;

  if p_idempotency_key is not null then
    select id into v_existing from public.ledger_entries where idempotency_key = p_idempotency_key;
    if v_existing is not null then
      return v_existing;
    end if;
  end if;

  select * into v_wallet from public.wallets where customer_id = p_customer_id for update;
  if not found then
    raise exception 'WALLET_NOT_FOUND' using errcode = 'P0001';
  end if;

  select admin_id into v_admin from public.profiles where id = p_customer_id and role = 'customer';
  if v_admin is null then
    raise exception 'CUSTOMER_NOT_ENROLLED' using errcode = 'P0001';
  end if;

  if p_bucket = 'available' then
    v_balance := v_wallet.available_balance_usd + p_amount_usd;
  else
    v_balance := v_wallet.pending_balance_usd + p_amount_usd;
  end if;

  if v_balance < 0 then
    raise exception 'INSUFFICIENT_FUNDS' using errcode = 'P0001';
  end if;

  insert into public.ledger_entries (
    entry_group, customer_id, admin_id, wallet_id, bucket, amount_usd,
    balance_after_usd, entry_type, reference_type, reference_id,
    description, idempotency_key, created_by
  ) values (
    coalesce(p_entry_group, gen_random_uuid()), p_customer_id, v_admin, v_wallet.id, p_bucket, p_amount_usd,
    v_balance, p_entry_type, p_reference_type, p_reference_id,
    coalesce(p_description, ''), p_idempotency_key, p_created_by
  ) returning id into v_id;

  if p_bucket = 'available' then
    update public.wallets set
      available_balance_usd = available_balance_usd + p_amount_usd,
      lifetime_deposits_usd = lifetime_deposits_usd
        + case when p_entry_type = 'deposit' and p_amount_usd > 0 then p_amount_usd else 0 end,
      lifetime_earnings_usd = lifetime_earnings_usd
        + case when p_entry_type = 'mining_earning' and p_amount_usd > 0 then p_amount_usd else 0 end,
      updated_at = now()
    where id = v_wallet.id;
  else
    update public.wallets set
      pending_balance_usd = pending_balance_usd + p_amount_usd,
      updated_at = now()
    where id = v_wallet.id;
  end if;

  return v_id;
end;
$$;

create or replace function app_private.post_ledger_transfer(
  p_customer_id uuid,
  p_from public.ledger_bucket,
  p_to public.ledger_bucket,
  p_amount_usd numeric,
  p_entry_type public.ledger_entry_type,
  p_reference_type text,
  p_reference_id uuid,
  p_description text,
  p_idempotency_key text default null,
  p_created_by uuid default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_group uuid := gen_random_uuid();
  v_existing uuid;
  v_in uuid;
begin
  if p_amount_usd is null or p_amount_usd <= 0 then
    raise exception 'INVALID_AMOUNT' using errcode = 'P0001';
  end if;

  if p_idempotency_key is not null then
    select id into v_existing from public.ledger_entries where idempotency_key = p_idempotency_key || ':out';
    if v_existing is not null then
      select id into v_existing from public.ledger_entries where idempotency_key = p_idempotency_key || ':in';
      return v_existing;
    end if;
  end if;

  perform app_private.post_ledger_entry(
    p_customer_id, p_from, -p_amount_usd, p_entry_type,
    p_reference_type, p_reference_id, p_description,
    case when p_idempotency_key is null then null else p_idempotency_key || ':out' end,
    v_group, p_created_by
  );

  v_in := app_private.post_ledger_entry(
    p_customer_id, p_to, p_amount_usd, p_entry_type,
    p_reference_type, p_reference_id, p_description,
    case when p_idempotency_key is null then null else p_idempotency_key || ':in' end,
    v_group, p_created_by
  );

  return v_in;
end;
$$;

/* ================================================================== */
/* 9.3 Contracts and accrual                                           */
/* ================================================================== */

create or replace function public.purchase_contract(
  p_machine_id uuid,
  p_hashrate_ths numeric,
  p_duration_days integer,
  p_idempotency_key text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_customer uuid := (select auth.uid());
  v_profile public.profiles;
  v_machine public.mining_machines;
  v_existing uuid;
  v_contract_id uuid;
  v_number text;
  v_total numeric(18,2);
  v_fee_rate numeric(6,4) := 0.10;
  v_start timestamptz := now();
begin
  select * into v_profile from public.profiles where id = v_customer;
  if not found or v_profile.role <> 'customer' or v_profile.status <> 'active' then
    raise exception 'CUSTOMER_NOT_ACTIVE' using errcode = '42501';
  end if;

  if p_idempotency_key is not null then
    select reference_id into v_existing from public.ledger_entries
    where idempotency_key = p_idempotency_key and entry_type = 'contract_purchase';
    if v_existing is not null then
      return v_existing;
    end if;
  end if;

  if p_hashrate_ths is null or p_hashrate_ths <= 0 or p_duration_days is null or p_duration_days <= 0 then
    raise exception 'INVALID_RENTAL_PARAMS' using errcode = 'P0001';
  end if;

  select * into v_machine from public.mining_machines where id = p_machine_id for update;
  if not found then
    raise exception 'MACHINE_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_machine.status <> 'active' then
    raise exception 'MACHINE_NOT_RENTABLE' using errcode = 'P0001';
  end if;
  if p_hashrate_ths < v_machine.minimum_rental_ths then
    raise exception 'BELOW_MINIMUM_RENTAL' using errcode = 'P0001';
  end if;
  if p_duration_days < v_machine.minimum_duration_days then
    raise exception 'BELOW_MINIMUM_DURATION' using errcode = 'P0001';
  end if;
  if (v_machine.capacity_ths - v_machine.rented_ths) < p_hashrate_ths then
    raise exception 'INSUFFICIENT_CAPACITY' using errcode = 'P0001';
  end if;

  select coalesce((value)::text::numeric, 0.10) into v_fee_rate
  from public.system_settings where key = 'platform.default_fee_rate';
  v_fee_rate := coalesce(v_fee_rate, 0.10);

  v_total := round(p_hashrate_ths * v_machine.unit_price_usd_per_ths_day * p_duration_days, 2);
  if v_total <= 0 then
    raise exception 'INVALID_RENTAL_PARAMS' using errcode = 'P0001';
  end if;

  v_number := app_private.next_contract_number();

  insert into public.mining_contracts (
    contract_number, customer_id, admin_id, machine_id, hashrate_ths, duration_days,
    unit_price_usd_per_ths_day, total_price_usd, fee_rate,
    projected_daily_output_usd_per_ths, estimated_daily_output_usd, status
  ) values (
    v_number, v_customer, v_profile.admin_id, p_machine_id, p_hashrate_ths, p_duration_days,
    v_machine.unit_price_usd_per_ths_day, v_total, v_fee_rate,
    v_machine.projected_daily_output_usd_per_ths,
    round(p_hashrate_ths * v_machine.projected_daily_output_usd_per_ths, 6), 'pending'
  ) returning id into v_contract_id;

  perform app_private.post_ledger_entry(
    v_customer, 'available', -v_total, 'contract_purchase', 'contract', v_contract_id,
    format('Rental %s — %s TH/s for %s days', v_number, p_hashrate_ths, p_duration_days),
    p_idempotency_key, null, v_customer
  );

  update public.mining_contracts set
    status = 'active',
    start_at = v_start,
    end_at = v_start + make_interval(days => p_duration_days),
    last_accrued_at = v_start
  where id = v_contract_id;

  update public.mining_machines
    set rented_ths = rented_ths + p_hashrate_ths
    where id = p_machine_id;

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values (v_customer, v_customer, v_profile.admin_id, 'contract.purchased',
    jsonb_build_object('contract_id', v_contract_id, 'contract_number', v_number, 'machine_id', p_machine_id, 'total_usd', v_total));

  insert into public.notifications (customer_id, admin_id, type, title, body, link, created_by)
  values (v_customer, v_profile.admin_id, 'contract', 'Contract active',
    format('Contract %s is active. Projected output is an estimate and not guaranteed — review the Mining Risk Disclosure.', v_number),
    '/dashboard/contracts/' || v_contract_id::text, v_customer);

  perform app_private.write_audit(
    v_customer, 'create', 'mining_contracts', v_contract_id::text, null,
    jsonb_build_object('contract_number', v_number, 'machine_id', p_machine_id, 'hashrate_ths', p_hashrate_ths,
      'duration_days', p_duration_days, 'total_price_usd', v_total, 'status', 'active')
  );

  return v_contract_id;
end;
$$;

create or replace function public.cancel_contract(
  p_contract_id uuid,
  p_reason text
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_contract public.mining_contracts;
  v_refund numeric(18,2) := 0;
  v_policy jsonb;
  v_remaining_seconds numeric;
  v_total_seconds numeric;
begin
  if not (app_private.is_super_admin() or app_private.has_permission('contracts.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'REASON_REQUIRED' using errcode = 'P0001';
  end if;

  select * into v_contract from public.mining_contracts where id = p_contract_id for update;
  if not found then
    raise exception 'CONTRACT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not app_private.manages_customer(v_contract.customer_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if v_contract.status not in ('active', 'suspended') then
    raise exception 'CONTRACT_NOT_ACTIVE' using errcode = 'P0001';
  end if;

  select value into v_policy from public.system_settings where key = 'platform.refund_policy';
  if coalesce((v_policy ->> 'enabled')::boolean, true) and v_contract.end_at is not null and v_contract.start_at is not null then
    v_total_seconds := extract(epoch from (v_contract.end_at - v_contract.start_at));
    v_remaining_seconds := greatest(0, extract(epoch from (v_contract.end_at - now())));
    if v_total_seconds > 0 and v_remaining_seconds > 0 then
      v_refund := round(v_contract.total_price_usd * (v_remaining_seconds / v_total_seconds), 2);
    end if;
  end if;

  update public.mining_contracts set
    status = 'cancelled',
    cancelled_at = now(),
    cancel_reason = btrim(p_reason)
  where id = p_contract_id;

  update public.mining_machines
    set rented_ths = greatest(0, rented_ths - v_contract.hashrate_ths)
    where id = v_contract.machine_id;

  if v_refund > 0 then
    perform app_private.post_ledger_entry(
      v_contract.customer_id, 'available', v_refund, 'contract_refund', 'contract', p_contract_id,
      format('Pro-rata refund for cancelled contract %s', v_contract.contract_number),
      'contract-cancel-refund:' || p_contract_id::text, null, (select auth.uid())
    );
  end if;

  insert into public.notifications (customer_id, admin_id, type, title, body, link, created_by)
  values (v_contract.customer_id, v_contract.admin_id, 'contract', 'Contract cancelled',
    format('Contract %s was cancelled. %s', v_contract.contract_number,
      case when v_refund > 0 then format('A pro-rata refund of $%s was credited to your wallet.', to_char(v_refund, 'FM999999990.00'))
           else 'No refund applied.' end),
    '/dashboard/contracts/' || p_contract_id::text, (select auth.uid()));

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values ((select auth.uid()), v_contract.customer_id, v_contract.admin_id, 'contract.cancelled',
    jsonb_build_object('contract_id', p_contract_id, 'reason', btrim(p_reason), 'refund_usd', v_refund));

  perform app_private.write_audit(
    (select auth.uid()), 'status_change', 'mining_contracts', p_contract_id::text,
    jsonb_build_object('status', v_contract.status),
    jsonb_build_object('status', 'cancelled', 'reason', btrim(p_reason), 'refund_usd', v_refund)
  );
end;
$$;

create or replace function public.accrue_contract(
  p_contract_id uuid,
  p_until timestamptz default now()
)
returns numeric
language plpgsql security definer set search_path = ''
as $$
declare
  v_contract public.mining_contracts;
  v_from timestamptz;
  v_to timestamptz;
  v_hours numeric;
  v_downtime_hours numeric := 0;
  v_uptime numeric := 1;
  v_gross numeric(18,6);
  v_fee numeric(18,6);
  v_net numeric(18,6);
  v_accrual_id uuid;
  v_ledger_id uuid;
begin
  select * into v_contract from public.mining_contracts where id = p_contract_id for update;
  if not found then
    return 0;
  end if;
  if v_contract.status <> 'active' or v_contract.start_at is null or v_contract.end_at is null then
    return 0;
  end if;

  v_from := greatest(coalesce(v_contract.last_accrued_at, v_contract.start_at), v_contract.start_at);
  v_to := least(p_until, v_contract.end_at);
  if v_to <= v_from then
    if p_until >= v_contract.end_at then
      update public.mining_contracts set status = 'completed' where id = p_contract_id;
      update public.mining_machines set rented_ths = greatest(0, rented_ths - v_contract.hashrate_ths)
        where id = v_contract.machine_id;
    end if;
    return 0;
  end if;

  v_hours := extract(epoch from (v_to - v_from)) / 3600.0;

  select coalesce(sum(
    extract(epoch from (
      least(mw.ends_at, v_to) - greatest(mw.starts_at, v_from)
    )) / 3600.0
  ), 0) into v_downtime_hours
  from public.maintenance_windows mw
  where mw.machine_id = v_contract.machine_id
    and mw.affects_accrual
    and mw.starts_at < v_to
    and mw.ends_at > v_from;

  v_uptime := greatest(0::numeric, least(1::numeric, 1 - (v_downtime_hours / v_hours)));

  v_gross := round(v_contract.hashrate_ths * v_contract.projected_daily_output_usd_per_ths * (v_hours / 24.0) * v_uptime, 6);
  v_fee := round(v_gross * v_contract.fee_rate, 6);
  v_net := v_gross - v_fee;
  if v_net < 0 then
    v_net := 0;
  end if;

  insert into public.mining_accruals (
    contract_id, customer_id, admin_id, period_start, period_end, hashrate_ths,
    uptime_ratio, gross_output_usd, fee_usd, net_output_usd
  ) values (
    p_contract_id, v_contract.customer_id, v_contract.admin_id, v_from, v_to, v_contract.hashrate_ths,
    round(v_uptime, 4), v_gross, v_fee, v_net
  ) on conflict (contract_id, period_end) do nothing
  returning id into v_accrual_id;

  if v_accrual_id is null then
    -- Another accrual run already covered this period.
    return 0;
  end if;

  if v_net > 0 then
    v_ledger_id := app_private.post_ledger_entry(
      v_contract.customer_id, 'available', v_net, 'mining_earning', 'mining_accrual', v_accrual_id,
      format('Estimated mining output for %s', v_contract.contract_number),
      'accrual:' || v_accrual_id::text, null, null
    );
    update public.mining_accruals set ledger_entry_id = v_ledger_id where id = v_accrual_id;
  end if;

  update public.mining_contracts set
    last_accrued_at = v_to,
    accrued_total_usd = accrued_total_usd + v_net
  where id = p_contract_id;

  if v_to >= v_contract.end_at then
    update public.mining_contracts set status = 'completed' where id = p_contract_id;
    update public.mining_machines set rented_ths = greatest(0, rented_ths - v_contract.hashrate_ths)
      where id = v_contract.machine_id;
  end if;

  if v_net >= 0.01 then
    insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
    values (null, v_contract.customer_id, v_contract.admin_id, 'mining.accrued',
      jsonb_build_object('contract_id', p_contract_id, 'net_usd', v_net, 'period_end', v_to));

    insert into public.notifications (customer_id, admin_id, type, title, body, link)
    values (v_contract.customer_id, v_contract.admin_id, 'mining', 'Estimated mining output posted',
      format('Estimated output of $%s (after fees) was recorded for contract %s. Actual output varies and is not guaranteed.',
        to_char(v_net, 'FM999999990.000000'), v_contract.contract_number),
      '/dashboard/performance');
  end if;

  return v_net;
end;
$$;

create or replace function public.accrue_all_contracts(
  p_until timestamptz default now()
)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_enabled boolean;
  v_contract record;
  v_count integer := 0;
  v_net numeric;
begin
  select coalesce((value)::text::boolean, true) into v_enabled
  from public.system_settings where key = 'platform.accrual_enabled';
  if not coalesce(v_enabled, true) then
    return 0;
  end if;

  for v_contract in
    select id from public.mining_contracts
    where status = 'active' and end_at is not null and end_at > now() - interval '1 day'
  loop
    v_net := public.accrue_contract(v_contract.id, p_until);
    if v_net > 0 then
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end;
$$;

/* ================================================================== */
/* 9.4 Deposits and withdrawals                                        */
/* ================================================================== */

create or replace function public.create_deposit(
  p_method public.payment_method,
  p_amount_usd numeric,
  p_asset public.crypto_asset default null,
  p_network text default null,
  p_tx_hash text default null,
  p_proof_path text default null,
  p_bank_reference text default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_customer uuid := (select auth.uid());
  v_profile public.profiles;
  v_min numeric;
  v_id uuid;
  v_ref text;
begin
  select * into v_profile from public.profiles where id = v_customer;
  if not found or v_profile.role <> 'customer' or v_profile.status <> 'active' then
    raise exception 'CUSTOMER_NOT_ACTIVE' using errcode = '42501';
  end if;

  select coalesce((value)::text::numeric, 100) into v_min
  from public.system_settings where key = 'platform.min_deposit_usd';
  if p_amount_usd is null or p_amount_usd < coalesce(v_min, 100) then
    raise exception 'BELOW_MINIMUM_DEPOSIT' using errcode = 'P0001';
  end if;
  if p_method = 'crypto' and p_asset is null then
    raise exception 'ASSET_REQUIRED' using errcode = 'P0001';
  end if;

  v_ref := app_private.make_reference('DEP');

  insert into public.deposits (
    reference, customer_id, admin_id, method, asset, network, amount_usd,
    bank_reference, tx_hash, proof_path, status
  ) values (
    v_ref, v_customer, v_profile.admin_id, p_method, p_asset, p_network, round(p_amount_usd, 2),
    p_bank_reference, p_tx_hash, p_proof_path, 'pending'
  ) returning id into v_id;

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values (v_customer, v_customer, v_profile.admin_id, 'deposit.created',
    jsonb_build_object('deposit_id', v_id, 'reference', v_ref, 'method', p_method, 'amount_usd', round(p_amount_usd, 2)));

  perform app_private.write_audit(
    v_customer, 'create', 'deposits', v_id::text, null,
    jsonb_build_object('reference', v_ref, 'method', p_method, 'amount_usd', round(p_amount_usd, 2), 'status', 'pending')
  );

  return v_id;
end;
$$;

create or replace function public.review_deposit(
  p_deposit_id uuid,
  p_decision text,
  p_reason text default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_deposit public.deposits;
  v_actor uuid := (select auth.uid());
  v_new public.deposit_status;
begin
  if not (app_private.is_super_admin() or app_private.has_permission('deposits.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_deposit from public.deposits where id = p_deposit_id for update;
  if not found then
    raise exception 'DEPOSIT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not app_private.manages_customer(v_deposit.customer_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_decision = 'start_review' then
    if v_deposit.status <> 'pending' then
      raise exception 'DEPOSIT_ALREADY_REVIEWED' using errcode = 'P0001';
    end if;
    update public.deposits set status = 'processing', reviewed_by = v_actor, reviewed_at = now()
      where id = p_deposit_id;
    v_new := 'processing';
  elsif p_decision = 'confirm' then
    if v_deposit.status not in ('pending', 'processing') then
      raise exception 'DEPOSIT_ALREADY_REVIEWED' using errcode = 'P0001';
    end if;
    perform app_private.post_ledger_entry(
      v_deposit.customer_id, 'available', v_deposit.amount_usd, 'deposit', 'deposit', v_deposit.id,
      format('Deposit %s confirmed', v_deposit.reference),
      'deposit:' || v_deposit.id::text, null, v_actor
    );
    update public.deposits set status = 'confirmed', reviewed_by = v_actor, reviewed_at = now(),
      confirmed_at = now() where id = p_deposit_id;
    v_new := 'confirmed';
    insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
    values (v_actor, v_deposit.customer_id, v_deposit.admin_id, 'deposit.confirmed',
      jsonb_build_object('deposit_id', v_deposit.id, 'amount_usd', v_deposit.amount_usd));
  elsif p_decision in ('reject', 'fail') then
    if v_deposit.status not in ('pending', 'processing') then
      raise exception 'DEPOSIT_ALREADY_REVIEWED' using errcode = 'P0001';
    end if;
    if p_reason is null or char_length(btrim(p_reason)) < 3 then
      raise exception 'REASON_REQUIRED' using errcode = 'P0001';
    end if;
    v_new := case when p_decision = 'reject' then 'rejected'::public.deposit_status else 'failed'::public.deposit_status end;
    update public.deposits set status = v_new, reviewed_by = v_actor, reviewed_at = now(),
      rejection_reason = btrim(p_reason) where id = p_deposit_id;
  else
    raise exception 'INVALID_DECISION' using errcode = 'P0001';
  end if;

  perform app_private.write_audit(
    v_actor, case when p_decision = 'confirm' then 'approve' when p_decision in ('reject', 'fail') then 'reject' else 'status_change' end,
    'deposits', p_deposit_id::text,
    jsonb_build_object('status', v_deposit.status),
    jsonb_build_object('status', v_new, 'reason', p_reason)
  );
end;
$$;

create or replace function public.request_withdrawal(
  p_method public.payment_method,
  p_amount_usd numeric,
  p_destination jsonb,
  p_payout_method_id uuid default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_customer uuid := (select auth.uid());
  v_profile public.profiles;
  v_min numeric := 50;
  v_fee numeric := 0;
  v_net numeric;
  v_id uuid;
  v_ref text;
  v_dest jsonb := coalesce(p_destination, '{}'::jsonb);
begin
  select * into v_profile from public.profiles where id = v_customer;
  if not found or v_profile.role <> 'customer' or v_profile.status <> 'active' then
    raise exception 'CUSTOMER_NOT_ACTIVE' using errcode = '42501';
  end if;

  select coalesce((value)::text::numeric, 50) into v_min
  from public.system_settings where key = 'platform.min_withdrawal_usd';
  select coalesce((value)::text::numeric, 10) into v_fee
  from public.system_settings where key = 'platform.withdrawal_fee_usd';
  v_min := coalesce(v_min, 50);
  v_fee := coalesce(v_fee, 10);

  if p_amount_usd is null or p_amount_usd < v_min then
    raise exception 'BELOW_MINIMUM_WITHDRAWAL' using errcode = 'P0001';
  end if;
  v_net := round(p_amount_usd - v_fee, 2);
  if v_net <= 0 then
    raise exception 'INVALID_AMOUNT' using errcode = 'P0001';
  end if;

  if p_method = 'crypto' then
    if (v_dest ->> 'asset') is null or (v_dest ->> 'address') is null then
      raise exception 'DESTINATION_REQUIRED' using errcode = 'P0001';
    end if;
  else
    if (v_dest ->> 'bank_account_number') is null then
      raise exception 'DESTINATION_REQUIRED' using errcode = 'P0001';
    end if;
  end if;

  v_ref := app_private.make_reference('WD');

  insert into public.withdrawals (
    reference, customer_id, admin_id, method, asset, network, destination_address,
    bank_name, bank_account_name, bank_account_number, amount_usd, fee_usd, status
  ) values (
    v_ref, v_customer, v_profile.admin_id, p_method,
    case when p_method = 'crypto' then (v_dest ->> 'asset')::public.crypto_asset else null end,
    v_dest ->> 'network',
    v_dest ->> 'address',
    v_dest ->> 'bank_name', v_dest ->> 'bank_account_name', v_dest ->> 'bank_account_number',
    round(p_amount_usd, 2), round(v_fee, 2), 'pending'
  ) returning id into v_id;

  -- Hold funds: available -> pending. Aborts if the balance is insufficient.
  perform app_private.post_ledger_transfer(
    v_customer, 'available', 'pending', round(p_amount_usd, 2), 'withdrawal', 'withdrawal', v_id,
    format('Withdrawal request %s', v_ref), 'withdrawal:' || v_id::text, v_customer
  );

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values (v_customer, v_customer, v_profile.admin_id, 'withdrawal.requested',
    jsonb_build_object('withdrawal_id', v_id, 'reference', v_ref, 'method', p_method, 'amount_usd', round(p_amount_usd, 2)));

  perform app_private.write_audit(
    v_customer, 'create', 'withdrawals', v_id::text, null,
    jsonb_build_object('reference', v_ref, 'method', p_method, 'amount_usd', round(p_amount_usd, 2),
      'fee_usd', round(v_fee, 2), 'destination_address', v_dest ->> 'address',
      'bank_account_number', v_dest ->> 'bank_account_number', 'status', 'pending')
  );

  return v_id;
end;
$$;

create or replace function public.review_withdrawal(
  p_withdrawal_id uuid,
  p_decision text,
  p_reason text default null,
  p_tx_hash text default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_w public.withdrawals;
  v_actor uuid := (select auth.uid());
  v_new public.withdrawal_status;
  v_action public.audit_action := 'status_change';
begin
  if not (app_private.is_super_admin() or app_private.has_permission('withdrawals.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_w from public.withdrawals where id = p_withdrawal_id for update;
  if not found then
    raise exception 'WITHDRAWAL_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not app_private.manages_customer(v_w.customer_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_decision = 'approve' then
    if v_w.status not in ('pending', 'verification_required') then
      raise exception 'INVALID_WITHDRAWAL_TRANSITION' using errcode = 'P0001';
    end if;
    v_new := 'approved';
    update public.withdrawals set status = v_new, approved_by = v_actor, approved_at = now(),
      reviewed_by = v_actor, reviewed_at = now() where id = p_withdrawal_id;
    v_action := 'approve';
  elsif p_decision = 'start_processing' then
    if v_w.status <> 'approved' then
      raise exception 'INVALID_WITHDRAWAL_TRANSITION' using errcode = 'P0001';
    end if;
    v_new := 'processing';
    update public.withdrawals set status = v_new where id = p_withdrawal_id;
  elsif p_decision = 'require_verification' then
    if v_w.status <> 'pending' then
      raise exception 'INVALID_WITHDRAWAL_TRANSITION' using errcode = 'P0001';
    end if;
    v_new := 'verification_required';
    update public.withdrawals set status = v_new where id = p_withdrawal_id;
  elsif p_decision = 'mark_completed' then
    if v_w.status not in ('approved', 'processing') then
      raise exception 'INVALID_WITHDRAWAL_TRANSITION' using errcode = 'P0001';
    end if;
    perform app_private.post_ledger_entry(
      v_w.customer_id, 'pending', -v_w.amount_usd, 'withdrawal', 'withdrawal', v_w.id,
      format('Withdrawal %s paid', v_w.reference),
      'withdrawal-paid:' || v_w.id::text, null, v_actor
    );
    v_new := 'completed';
    update public.withdrawals set status = v_new, paid_at = now(), reviewed_by = v_actor,
      reviewed_at = now(), tx_hash = coalesce(nullif(btrim(p_tx_hash), ''), tx_hash)
      where id = p_withdrawal_id;
    v_action := 'approve';
  elsif p_decision = 'reject' then
    if v_w.status not in ('pending', 'verification_required', 'approved', 'processing') then
      raise exception 'INVALID_WITHDRAWAL_TRANSITION' using errcode = 'P0001';
    end if;
    if p_reason is null or char_length(btrim(p_reason)) < 3 then
      raise exception 'REASON_REQUIRED' using errcode = 'P0001';
    end if;
    perform app_private.post_ledger_entry(
      v_w.customer_id, 'pending', -v_w.amount_usd, 'withdrawal_reversal', 'withdrawal', v_w.id,
      format('Withdrawal %s rejected — funds returned', v_w.reference),
      'withdrawal-reversal:' || v_w.id::text, null, v_actor
    );
    perform app_private.post_ledger_entry(
      v_w.customer_id, 'available', v_w.amount_usd, 'withdrawal_reversal', 'withdrawal', v_w.id,
      format('Withdrawal %s rejected — funds returned', v_w.reference),
      'withdrawal-reversal-in:' || v_w.id::text, null, v_actor
    );
    v_new := 'rejected';
    update public.withdrawals set status = v_new, rejection_reason = btrim(p_reason),
      reviewed_by = v_actor, reviewed_at = now() where id = p_withdrawal_id;
    v_action := 'reject';
  else
    raise exception 'INVALID_DECISION' using errcode = 'P0001';
  end if;

  perform app_private.write_audit(
    v_actor, v_action, 'withdrawals', p_withdrawal_id::text,
    jsonb_build_object('status', v_w.status),
    jsonb_build_object('status', v_new, 'reason', p_reason, 'tx_hash', p_tx_hash)
  );
end;
$$;

create or replace function public.cancel_withdrawal(p_withdrawal_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_w public.withdrawals;
  v_actor uuid := (select auth.uid());
begin
  select * into v_w from public.withdrawals where id = p_withdrawal_id for update;
  if not found or v_w.customer_id <> v_actor then
    raise exception 'WITHDRAWAL_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_w.status <> 'pending' then
    raise exception 'INVALID_WITHDRAWAL_TRANSITION' using errcode = 'P0001';
  end if;

  perform app_private.post_ledger_entry(
    v_w.customer_id, 'pending', -v_w.amount_usd, 'withdrawal_reversal', 'withdrawal', v_w.id,
    format('Withdrawal %s cancelled — funds returned', v_w.reference),
    'withdrawal-cancel-out:' || v_w.id::text, null, v_actor
  );
  perform app_private.post_ledger_entry(
    v_w.customer_id, 'available', v_w.amount_usd, 'withdrawal_reversal', 'withdrawal', v_w.id,
    format('Withdrawal %s cancelled — funds returned', v_w.reference),
    'withdrawal-cancel-in:' || v_w.id::text, null, v_actor
  );

  update public.withdrawals set status = 'cancelled' where id = p_withdrawal_id;
  perform app_private.write_audit(v_actor, 'status_change', 'withdrawals', p_withdrawal_id::text,
    jsonb_build_object('status', 'pending'), jsonb_build_object('status', 'cancelled'));
end;
$$;

create or replace function public.get_payment_instructions()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_value jsonb;
begin
  if (select auth.uid()) is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select value into v_value from public.system_settings where key = 'payment.deposit_instructions';
  return coalesce(v_value, '{}'::jsonb);
end;
$$;

/* ================================================================== */
/* 9.5 Dashboard reads and event writers                               */
/* ================================================================== */

create or replace function public.get_customer_dashboard()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'wallet', (select to_jsonb(w) from public.wallets w where w.customer_id = v_uid),
    'active_contracts', (select count(*) from public.mining_contracts mc where mc.customer_id = v_uid and mc.status = 'active'),
    'estimated_daily_output_usd', (select coalesce(sum(mc.estimated_daily_output_usd), 0) from public.mining_contracts mc where mc.customer_id = v_uid and mc.status = 'active'),
    'unread_notifications', (select count(*) from public.notifications n where n.customer_id = v_uid and n.read_at is null),
    'recent_transactions', (
      select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select le.id, le.entry_type, le.bucket, le.amount_usd, le.balance_after_usd, le.description, le.created_at
        from public.ledger_entries le where le.customer_id = v_uid
        order by le.created_at desc limit 10
      ) t
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.get_admin_overview(p_admin_id uuid default null)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_scope uuid;
  v_result jsonb;
begin
  if not app_private.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  v_scope := case when app_private.is_super_admin() and p_admin_id is not null
                  then p_admin_id else (select auth.uid()) end;

  select jsonb_build_object(
    'scope_admin_id', v_scope,
    'total_customers', (select count(*) from public.profiles p where p.role = 'customer' and (app_private.is_super_admin() or p.admin_id = v_scope)),
    'active_contracts', (select count(*) from public.mining_contracts mc where mc.status = 'active' and (app_private.is_super_admin() or mc.admin_id = v_scope)),
    'pending_deposits', (select count(*) from public.deposits d where d.status in ('pending', 'processing') and (app_private.is_super_admin() or d.admin_id = v_scope)),
    'pending_withdrawals', (select count(*) from public.withdrawals w where w.status in ('pending', 'verification_required', 'approved', 'processing') and (app_private.is_super_admin() or w.admin_id = v_scope)),
    'revenue_30d_usd', (select coalesce(sum(-le.amount_usd), 0) from public.ledger_entries le where le.entry_type = 'contract_purchase' and le.created_at >= now() - interval '30 days' and (app_private.is_super_admin() or le.admin_id = v_scope)),
    'daily_7d', (
      select coalesce(jsonb_agg(row_to_json(s)), '[]'::jsonb) from (
        select date_trunc('day', le.created_at)::date as day,
               coalesce(sum(case when le.entry_type = 'deposit' then le.amount_usd else 0 end), 0) as deposits_usd,
               coalesce(sum(case when le.entry_type = 'withdrawal' then -le.amount_usd else 0 end), 0) as withdrawals_usd
        from public.ledger_entries le
        where le.created_at >= now() - interval '7 days'
          and (app_private.is_super_admin() or le.admin_id = v_scope)
        group by 1 order by 1
      ) s
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.get_financial_report(
  p_from date,
  p_to date,
  p_admin_id uuid default null
)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_scope uuid;
  v_result jsonb;
begin
  if not app_private.has_permission('finance.view') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  v_scope := case when app_private.is_super_admin() and p_admin_id is not null
                  then p_admin_id else (select auth.uid()) end;

  select jsonb_build_object(
    'from', p_from,
    'to', p_to,
    'scope_admin_id', v_scope,
    'totals', (
      select jsonb_build_object(
        'deposits_usd', coalesce(sum(case when entry_type = 'deposit' then amount_usd else 0 end), 0),
        'withdrawals_usd', coalesce(sum(case when entry_type = 'withdrawal' then -amount_usd else 0 end), 0),
        'contract_sales_usd', coalesce(sum(case when entry_type = 'contract_purchase' then -amount_usd else 0 end), 0),
        'earnings_usd', coalesce(sum(case when entry_type = 'mining_earning' then amount_usd else 0 end), 0),
        'net_flow_usd', coalesce(sum(case when entry_type in ('deposit', 'withdrawal', 'contract_purchase', 'contract_refund', 'adjustment', 'bonus') then amount_usd else 0 end), 0)
      )
      from public.ledger_entries le
      where le.created_at >= p_from::timestamptz
        and le.created_at < (p_to + 1)::timestamptz
        and (app_private.is_super_admin() or le.admin_id = v_scope)
    ),
    'daily', (
      select coalesce(jsonb_agg(row_to_json(s) order by s.day), '[]'::jsonb) from (
        select date_trunc('day', le.created_at)::date as day,
               coalesce(sum(case when le.entry_type = 'deposit' then le.amount_usd else 0 end), 0) as deposits_usd,
               coalesce(sum(case when le.entry_type = 'withdrawal' then -le.amount_usd else 0 end), 0) as withdrawals_usd,
               coalesce(sum(case when le.entry_type = 'contract_purchase' then -le.amount_usd else 0 end), 0) as contract_sales_usd,
               coalesce(sum(case when le.entry_type = 'mining_earning' then le.amount_usd else 0 end), 0) as earnings_usd
        from public.ledger_entries le
        where le.created_at >= p_from::timestamptz
          and le.created_at < (p_to + 1)::timestamptz
          and (app_private.is_super_admin() or le.admin_id = v_scope)
        group by 1
      ) s
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.list_staff()
returns table (id uuid, full_name text, role public.app_role)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (app_private.is_super_admin()
          or app_private.has_permission('admins.manage')
          or app_private.has_permission('support.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  return query
    select p.id, p.full_name, p.role
    from public.profiles p
    where p.role <> 'customer' and p.status = 'active'
    order by p.full_name;
end;
$$;

create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.notifications
    set read_at = now()
    where customer_id = (select auth.uid())
      and read_at is null
      and (p_ids is null or id = any(p_ids));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.record_activity(
  p_event_type text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_profile public.profiles;
  v_customer uuid;
begin
  if v_actor is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select * into v_profile from public.profiles where id = v_actor;
  if not found then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  v_customer := case when v_profile.role = 'customer' then v_actor else null end;

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata, ip, user_agent)
  values (v_actor, v_customer, v_profile.admin_id, p_event_type, coalesce(p_metadata, '{}'::jsonb),
    app_private.request_ip(), app_private.request_user_agent());
end;
$$;

create or replace function public.record_security_event(
  p_event_type public.security_event_type,
  p_email extensions.citext default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  insert into public.security_events (user_id, email_attempted, event_type, metadata, ip, user_agent)
  values (v_user, p_email, p_event_type, coalesce(p_metadata, '{}'::jsonb),
    app_private.request_ip(), app_private.request_user_agent());
end;
$$;

/* ================================================================== */
/* Auth triggers (defined last: depend on the functions above)         */
/* ================================================================== */

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_confirmed();

create trigger on_auth_user_updated
  after update of email, phone on auth.users
  for each row execute function public.handle_user_updated();
