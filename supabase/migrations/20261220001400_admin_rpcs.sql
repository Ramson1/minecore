-- 20261220001400_admin_rpcs.sql
-- Console mutations that have no customer-facing path: balance adjustments,
-- role-permission matrix edits, system settings edits, support ticket RPCs.
-- All are security definer, set search_path = '', and check permissions.

alter type public.audit_action add value if not exists 'adjust';

/* ================================================================== */
/* Finance: manual adjustment                                         */
/* ================================================================== */

create or replace function public.post_adjustment(
  p_customer_id uuid,
  p_amount_usd numeric,
  p_reason text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_profile public.profiles;
  v_entry_id uuid;
begin
  if not (app_private.is_super_admin() or app_private.has_permission('finance.adjust')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_amount_usd is null or p_amount_usd = 0 then
    raise exception 'INVALID_AMOUNT' using errcode = 'P0001';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'REASON_REQUIRED' using errcode = 'P0001';
  end if;

  select * into v_profile from public.profiles
  where id = p_customer_id and role = 'customer';
  if not found then
    raise exception 'CUSTOMER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not app_private.manages_customer(p_customer_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  v_entry_id := app_private.post_ledger_entry(
    p_customer_id, 'available', round(p_amount_usd, 2), 'adjustment', 'adjustment', null,
    btrim(p_reason), 'adjustment:' || gen_random_uuid()::text, null, v_actor
  );

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values (v_actor, p_customer_id, v_profile.admin_id, 'wallet.adjusted',
    jsonb_build_object('amount_usd', round(p_amount_usd, 2), 'reason', btrim(p_reason), 'ledger_entry_id', v_entry_id));

  insert into public.notifications (customer_id, admin_id, type, title, body, link, created_by)
  values (
    p_customer_id, v_profile.admin_id, 'system',
    case when p_amount_usd > 0 then 'Wallet credit posted' else 'Wallet debit posted' end,
    format('A manual %s of $%s was posted to your available balance. Reason: %s',
      case when p_amount_usd > 0 then 'credit' else 'debit' end,
      to_char(abs(round(p_amount_usd, 2)), 'FM999999990.00'), btrim(p_reason)),
    '/dashboard/wallet', v_actor
  );

  perform app_private.write_audit(
    v_actor, 'adjust', 'ledger_entries', v_entry_id::text, null,
    jsonb_build_object('customer_id', p_customer_id, 'amount_usd', round(p_amount_usd, 2),
      'reason', btrim(p_reason), 'entry_type', 'adjustment')
  );

  return v_entry_id;
end;
$$;

/* ================================================================== */
/* Settings                                                           */
/* ================================================================== */

create or replace function public.update_setting(
  p_key text,
  p_value jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_old jsonb;
begin
  if not (app_private.is_super_admin() or app_private.has_permission('settings.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_value is null then
    raise exception 'SETTING_VALUE_REQUIRED' using errcode = 'P0001';
  end if;

  select value into v_old from public.system_settings where key = p_key for update;
  if not found then
    raise exception 'SETTING_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_old = p_value then
    return;
  end if;

  update public.system_settings
    set value = p_value, updated_by = (select auth.uid()), updated_at = now()
    where key = p_key;

  perform app_private.write_audit(
    (select auth.uid()), 'settings_change', 'system_settings', p_key,
    v_old, p_value, jsonb_build_object('key', p_key)
  );
end;
$$;

/* ================================================================== */
/* Roles                                                              */
/* ================================================================== */

create or replace function public.set_role_permission(
  p_role public.app_role,
  p_permission_key text,
  p_enabled boolean
)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not (app_private.is_super_admin() or app_private.has_permission('roles.manage')) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_role = 'super_admin' then
    raise exception 'SUPER_ADMIN_LOCKED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.permissions where key = p_permission_key) then
    raise exception 'PERMISSION_NOT_FOUND' using errcode = 'P0001';
  end if;

  if coalesce(p_enabled, false) then
    insert into public.role_permissions (role, permission_key)
    values (p_role, p_permission_key)
    on conflict (role, permission_key) do nothing;
  else
    delete from public.role_permissions
    where role = p_role and permission_key = p_permission_key;
  end if;

  -- role_permissions_audit records the row change; add the actor intent.
  perform app_private.write_audit(
    (select auth.uid()), 'role_change', 'role_permissions', p_role::text || ':' || p_permission_key,
    jsonb_build_object('enabled', not coalesce(p_enabled, false)),
    jsonb_build_object('enabled', coalesce(p_enabled, false)),
    jsonb_build_object('role', p_role, 'permission_key', p_permission_key)
  );
end;
$$;

/* ================================================================== */
/* Support tickets                                                    */
/* ================================================================== */

create or replace function public.create_support_ticket(
  p_subject text,
  p_category text default 'general',
  p_priority public.ticket_priority default 'medium',
  p_body text default ''
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_customer uuid := (select auth.uid());
  v_profile public.profiles;
  v_ticket uuid;
begin
  select * into v_profile from public.profiles where id = v_customer;
  if not found or v_profile.role <> 'customer' or v_profile.status <> 'active' then
    raise exception 'CUSTOMER_NOT_ACTIVE' using errcode = '42501';
  end if;
  if p_subject is null or char_length(btrim(p_subject)) not between 3 and 160 then
    raise exception 'SUBJECT_REQUIRED' using errcode = 'P0001';
  end if;

  insert into public.support_tickets (
    ticket_number, customer_id, admin_id, subject, category, priority, status
  ) values (
    app_private.next_ticket_number(), v_customer, v_profile.admin_id,
    btrim(p_subject), coalesce(nullif(btrim(p_category), ''), 'general'),
    coalesce(p_priority, 'medium'), 'open'
  ) returning id into v_ticket;

  if p_body is not null and char_length(btrim(p_body)) > 0 then
    insert into public.ticket_messages (ticket_id, author_id, author_role, body)
    values (v_ticket, v_customer, 'customer', btrim(p_body));
  end if;

  insert into public.activity_events (actor_id, customer_id, admin_id, event_type, metadata)
  values (v_customer, v_customer, v_profile.admin_id, 'support.ticket_created',
    jsonb_build_object('ticket_id', v_ticket, 'subject', btrim(p_subject)));

  return v_ticket;
end;
$$;

create or replace function public.reply_ticket(
  p_ticket_id uuid,
  p_body text,
  p_is_internal boolean default false
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_profile public.profiles;
  v_ticket public.support_tickets;
  v_internal boolean := coalesce(p_is_internal, false);
  v_message uuid;
  v_status public.ticket_status;
begin
  select * into v_profile from public.profiles where id = v_actor;
  if not found or v_profile.status <> 'active' then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_ticket from public.support_tickets where id = p_ticket_id for update;
  if not found then
    raise exception 'TICKET_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_profile.role = 'customer' then
    if v_ticket.customer_id <> v_actor then
      raise exception 'FORBIDDEN' using errcode = '42501';
    end if;
    if v_internal then
      raise exception 'FORBIDDEN' using errcode = '42501';
    end if;
    if v_ticket.status in ('closed', 'resolved') then
      raise exception 'TICKET_CLOSED' using errcode = 'P0001';
    end if;
    v_status := 'awaiting_staff';
  else
    if not (
      app_private.is_super_admin()
      or (app_private.has_permission('support.manage') and app_private.manages_customer(v_ticket.customer_id))
    ) then
      raise exception 'FORBIDDEN' using errcode = '42501';
    end if;
    if v_ticket.status = 'closed' then
      raise exception 'TICKET_CLOSED' using errcode = 'P0001';
    end if;
    v_status := case when v_internal then v_ticket.status else 'awaiting_customer' end;
  end if;

  if p_body is null or char_length(btrim(p_body)) not between 1 and 5000 then
    raise exception 'MESSAGE_REQUIRED' using errcode = 'P0001';
  end if;

  insert into public.ticket_messages (ticket_id, author_id, author_role, body, is_internal)
  values (p_ticket_id, v_actor, v_profile.role, btrim(p_body), v_internal)
  returning id into v_message;

  update public.support_tickets set
    last_message_at = now(),
    status = v_status,
    assigned_to = case when v_profile.role = 'customer' then assigned_to
                       else coalesce(assigned_to, v_actor) end
  where id = p_ticket_id;

  if v_profile.role <> 'customer' and not v_internal then
    perform app_private.write_audit(
      v_actor, 'update', 'support_tickets', p_ticket_id::text,
      jsonb_build_object('status', v_ticket.status),
      jsonb_build_object('status', v_status, 'message_id', v_message)
    );
  end if;

  return v_message;
end;
$$;

/* ================================================================== */
/* Execute grants                                                     */
/* ================================================================== */

revoke all on function public.post_adjustment(uuid, numeric, text)
  from public, anon;
revoke all on function public.update_setting(text, jsonb)
  from public, anon;
revoke all on function public.set_role_permission(public.app_role, text, boolean)
  from public, anon;
revoke all on function public.create_support_ticket(text, text, public.ticket_priority, text)
  from public, anon;
revoke all on function public.reply_ticket(uuid, text, boolean)
  from public, anon;

grant execute on function public.post_adjustment(uuid, numeric, text)
  to authenticated, service_role;
grant execute on function public.update_setting(text, jsonb)
  to authenticated, service_role;
grant execute on function public.set_role_permission(public.app_role, text, boolean)
  to authenticated, service_role;
grant execute on function public.create_support_ticket(text, text, public.ticket_priority, text)
  to authenticated, service_role;
grant execute on function public.reply_ticket(uuid, text, boolean)
  to authenticated, service_role;
