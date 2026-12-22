-- 20261220000900_helpers.sql
-- app_private helper and trigger functions.
-- Source: docs/ARCHITECTURE.md sections 7, 8.4, 9-11.
-- Every function is security definer with an empty search_path and
-- schema-qualified identifiers.

create or replace function app_private.current_app_role()
returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.status = 'active';
$$;

create or replace function app_private.is_super_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(app_private.current_app_role() = 'super_admin', false);
$$;

create or replace function app_private.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(app_private.current_app_role() in (
    'super_admin', 'finance_admin', 'operations_admin',
    'support', 'compliance', 'analyst'
  ), false);
$$;

create or replace function app_private.has_permission(p_permission text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    app_private.is_super_admin()
    or exists (
      select 1
      from public.role_permissions rp
      where rp.role = app_private.current_app_role()
        and rp.permission_key = p_permission
    );
$$;

create or replace function app_private.manages_customer(p_customer_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    app_private.is_super_admin()
    or (
      app_private.is_staff()
      and exists (
        select 1
        from public.profiles p
        where p.id = p_customer_id
          and p.role = 'customer'
          and p.admin_id = (select auth.uid())
      )
    );
$$;

create or replace function app_private.can_access_customer(p_customer_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    p_customer_id = (select auth.uid())
    or app_private.manages_customer(p_customer_id);
$$;

/* ------------------------------------------------------------------ */
/* Audit helpers                                                       */
/* ------------------------------------------------------------------ */

create or replace function app_private.redact_jsonb(p_payload jsonb)
returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare
  v_result jsonb := p_payload;
begin
  if v_result is null then
    return null;
  end if;
  v_result := v_result - 'token_hash' - 'password' - 'otp' - 'secret';
  if v_result ? 'bank_account_number' and v_result->>'bank_account_number' is not null then
    v_result := jsonb_set(v_result, '{bank_account_number}',
      to_jsonb('****' || right(v_result->>'bank_account_number', 4)));
  end if;
  if v_result ? 'destination_address' and v_result->>'destination_address' is not null then
    v_result := jsonb_set(v_result, '{destination_address}',
      to_jsonb(left(v_result->>'destination_address', 6) || '...' ||
               right(v_result->>'destination_address', 4)));
  end if;
  if v_result ? 'address' and v_result->>'address' is not null then
    v_result := jsonb_set(v_result, '{address}',
      to_jsonb(left(v_result->>'address', 6) || '...' || right(v_result->>'address', 4)));
  end if;
  if v_result ? 'tx_hash' and v_result->>'tx_hash' is not null then
    v_result := jsonb_set(v_result, '{tx_hash}',
      to_jsonb(left(v_result->>'tx_hash', 10) || '...' || right(v_result->>'tx_hash', 6)));
  end if;
  return v_result;
end;
$$;

create or replace function app_private.request_ip()
returns inet
language sql stable set search_path = ''
as $$
  select nullif(btrim(split_part(
    coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-forwarded-for', ''),
    ',', 1)), '')::inet;
$$;

create or replace function app_private.request_user_agent()
returns text
language sql stable set search_path = ''
as $$
  select nullif(current_setting('request.headers', true), '')::jsonb ->> 'user-agent';
$$;

create or replace function app_private.write_audit(
  p_actor_id uuid,
  p_action public.audit_action,
  p_entity_table text,
  p_entity_id text,
  p_before jsonb,
  p_after jsonb,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_role public.app_role;
  v_email text;
  v_headers jsonb;
begin
  select p.role, p.email::text into v_role, v_email
  from public.profiles p where p.id = p_actor_id;

  begin
    v_headers := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  insert into public.audit_logs (
    actor_id, actor_role, actor_email, action, entity_table, entity_id,
    before, after, metadata, ip, user_agent, request_id
  ) values (
    p_actor_id, v_role, v_email, p_action, p_entity_table, p_entity_id,
    app_private.redact_jsonb(p_before), app_private.redact_jsonb(p_after), coalesce(p_metadata, '{}'::jsonb),
    app_private.request_ip(),
    nullif(v_headers ->> 'user-agent', ''),
    nullif(v_headers ->> 'x-request-id', '')
  );
end;
$$;

create or replace function app_private.block_mutation()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'APPEND_ONLY_TABLE: %', tg_table_name using errcode = '42501';
end;
$$;

create or replace function app_private.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

/* ------------------------------------------------------------------ */
/* Scope enforcement                                                   */
/* ------------------------------------------------------------------ */

create or replace function app_private.sync_customer_admin()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid;
begin
  -- Some tables (activity_events) allow system rows without a customer.
  if to_jsonb(new) ->> 'customer_id' is null then
    return new;
  end if;

  select p.admin_id into v_admin
  from public.profiles p
  where p.id = new.customer_id and p.role = 'customer';

  if v_admin is null then
    raise exception 'CUSTOMER_NOT_ENROLLED' using errcode = '23514';
  end if;

  if (to_jsonb(new) ->> 'admin_id') is null then
    new.admin_id := v_admin;
  elsif (to_jsonb(new) ->> 'admin_id')::uuid <> v_admin then
    -- Service-role and definer maintenance paths may bypass by running with
    -- auth.uid() null; everyone else must match the customer's book.
    if (select auth.uid()) is not null then
      raise exception 'ADMIN_SCOPE_MISMATCH' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

/* ------------------------------------------------------------------ */
/* Generic row-audit trigger                                           */
/* ------------------------------------------------------------------ */

create or replace function app_private.audit_row()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_is_staff boolean;
  v_action public.audit_action;
  v_before jsonb;
  v_after jsonb;
  v_entity_id text;
begin
  -- Customer self-service rows are recorded in activity_events by RPCs, not
  -- in the staff audit trail. Definer/service writes (auth.uid() null) and
  -- active staff writes are audited.
  if v_actor is not null then
    v_is_staff := app_private.is_staff();
    if not v_is_staff then
      return null;
    end if;
  end if;

  if tg_op = 'INSERT' then
    v_action := 'create';
    v_after := to_jsonb(new);
    v_before := null;
  elsif tg_op = 'UPDATE' then
    v_action := 'update';
    v_before := to_jsonb(old);
    v_after := to_jsonb(new);
    if v_before = v_after then
      return null;
    end if;
  else
    v_action := 'delete';
    v_before := to_jsonb(old);
    v_after := null;
  end if;

  v_entity_id := coalesce(
    case when tg_op = 'DELETE' then v_before ->> 'id' else v_after ->> 'id' end,
    case when tg_op = 'DELETE' then v_before ->> 'key' else v_after ->> 'key' end,
    case when tg_op = 'DELETE' then v_before ->> 'permission_key' else v_after ->> 'permission_key' end
  );

  perform app_private.write_audit(
    v_actor,
    v_action,
    tg_table_name,
    v_entity_id,
    v_before,
    v_after,
    jsonb_build_object('schema', tg_table_schema, 'operation', tg_op)
  );
  return null;
end;
$$;

/* ------------------------------------------------------------------ */
/* Customer status notifications                                       */
/* ------------------------------------------------------------------ */

create or replace function app_private.notify_status_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_type public.notification_type;
  v_title text;
  v_body text;
  v_link text;
  v_ref text;
begin
  if new.status is not distinct from old.status then
    return null;
  end if;

  if tg_table_name = 'deposits' then
    v_type := 'deposit';
    v_ref := new.reference;
    v_link := '/dashboard/deposit';
    case new.status
      when 'processing' then v_title := 'Deposit under review'; v_body := format('We started reviewing deposit %s.', v_ref);
      when 'confirmed' then v_title := 'Deposit confirmed'; v_body := format('Deposit %s was confirmed and credited to your USD wallet.', v_ref);
      when 'failed' then v_title := 'Deposit could not be verified'; v_body := format('Deposit %s failed verification. %s', v_ref, coalesce(new.rejection_reason, 'Please check the transfer and submit a new request.'));
      when 'rejected' then v_title := 'Deposit rejected'; v_body := format('Deposit %s was rejected. %s', v_ref, coalesce(new.rejection_reason, ''));
      else return null;
    end case;
  elsif tg_table_name = 'withdrawals' then
    v_type := 'withdrawal';
    v_ref := new.reference;
    v_link := '/dashboard/withdraw';
    case new.status
      when 'verification_required' then v_title := 'Withdrawal needs verification'; v_body := format('Withdrawal %s needs additional verification before it can be approved.', v_ref);
      when 'approved' then v_title := 'Withdrawal approved'; v_body := format('Withdrawal %s was approved and is queued for payout.', v_ref);
      when 'processing' then v_title := 'Withdrawal processing'; v_body := format('Withdrawal %s is being processed.', v_ref);
      when 'completed' then v_title := 'Withdrawal paid'; v_body := format('Withdrawal %s was marked paid.', v_ref);
      when 'rejected' then v_title := 'Withdrawal rejected'; v_body := format('Withdrawal %s was rejected and the amount returned to your available balance. %s', v_ref, coalesce(new.rejection_reason, ''));
      when 'cancelled' then v_title := 'Withdrawal cancelled'; v_body := format('Withdrawal %s was cancelled and the amount returned to your available balance.', v_ref);
      else return null;
    end case;
  elsif tg_table_name = 'support_tickets' then
    v_type := 'support';
    v_ref := new.ticket_number;
    v_link := '/dashboard/support/' || new.id::text;
    case new.status
      when 'awaiting_customer' then v_title := 'Support replied'; v_body := format('Your support ticket %s has a new reply.', v_ref);
      when 'awaiting_staff' then v_title := 'Support ticket received'; v_body := format('Your reply on ticket %s is waiting for the support team.', v_ref);
      when 'resolved' then v_title := 'Support ticket resolved'; v_body := format('Your support ticket %s was marked resolved.', v_ref);
      when 'closed' then v_title := 'Support ticket closed'; v_body := format('Your support ticket %s was closed.', v_ref);
      else return null;
    end case;
  else
    return null;
  end if;

  insert into public.notifications (customer_id, admin_id, type, title, body, link)
  values (new.customer_id, new.admin_id, v_type, v_title, v_body, v_link);

  return null;
end;
$$;

/* ------------------------------------------------------------------ */
/* Profile mutation guard                                              */
/* ------------------------------------------------------------------ */

create or replace function app_private.guard_profile_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new; -- service role / definer sync (auth triggers, RPCs)
  end if;

  if new.id = (select auth.uid()) then
    if new.role <> old.role
       or new.status <> old.status
       or new.admin_id is distinct from old.admin_id
       or new.email <> old.email
       or new.referral_code_used is distinct from old.referral_code_used
       or new.is_demo <> old.is_demo then
      raise exception 'PROFILE_FIELD_IMMUTABLE' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.role <> old.role or new.admin_id is distinct from old.admin_id or new.email <> old.email then
    if not app_private.has_permission('admins.manage') then
      raise exception 'ROLE_CHANGE_FORBIDDEN' using errcode = '42501';
    end if;
  end if;

  if new.status <> old.status and not app_private.has_permission('customers.manage') then
    raise exception 'STATUS_CHANGE_FORBIDDEN' using errcode = '42501';
  end if;

  return new;
end;
$$;

/* ------------------------------------------------------------------ */
/* Reference-number helpers                                            */
/* ------------------------------------------------------------------ */

create or replace function app_private.next_contract_number()
returns text
language sql volatile set search_path = ''
as $$
  select 'MC-' || to_char(now() at time zone 'utc', 'YYYY') || '-' ||
    lpad(nextval('public.mining_contract_number_seq')::text, 6, '0');
$$;

create or replace function app_private.next_ticket_number()
returns text
language sql volatile set search_path = ''
as $$
  select 'TCK-' || lpad(nextval('public.support_ticket_number_seq')::text, 6, '0');
$$;

create or replace function app_private.make_reference(p_prefix text)
returns text
language sql volatile set search_path = ''
as $$
  select p_prefix || '-' || to_char(now() at time zone 'utc', 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
$$;
