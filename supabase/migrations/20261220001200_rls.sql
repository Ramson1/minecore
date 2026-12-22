-- 20261220001200_rls.sql
-- Column grants, Row Level Security policies and execute grants.
-- Source: docs/ARCHITECTURE.md sections 8.2, 8.3 (permission keys mapped to
-- the application PERMISSIONS keys in lib/constants.ts).
--
-- Permission key mapping (architecture shorthand -> app key):
--   machines.read/write  -> machines.view / machines.manage
--   operations.read/manage -> operations.view / machines.manage
--   tickets.read/reply   -> support.view / support.manage
--   customers.update     -> customers.manage
--   referrals.manage_own -> customers.manage
--   activity.read        -> logs.view
--   reports.read         -> finance.view
--   audit.read           -> audit.view
--   security.read        -> security.view
--   settings.read        -> settings.view
--   admins.read          -> admins.manage

/* ================================================================== */
/* Column and table grants                                            */
/* ================================================================== */

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.mining_machines to anon, authenticated;
grant select on public.profiles, public.wallets, public.ledger_entries,
  public.mining_contracts, public.mining_accruals, public.deposits,
  public.withdrawals, public.payout_methods, public.notifications,
  public.support_tickets, public.ticket_messages, public.referral_codes,
  public.admin_invites, public.maintenance_windows, public.activity_events,
  public.security_events, public.audit_logs, public.permissions,
  public.role_permissions, public.system_settings, public.contact_messages
  to authenticated;

-- profiles: public columns only. Guard trigger rejects illegal field changes.
grant update (full_name, phone, country, timezone, marketing_opt_in, avatar_path)
  on public.profiles to authenticated;

-- machines: staff with machines.manage write metadata; rented_ths is owned by
-- the contract RPCs and is never writable by authenticated.
grant insert (slug, name, manufacturer, model, algorithm, capacity_ths,
  power_watts, unit_price_usd_per_ths_day, minimum_rental_ths,
  minimum_duration_days, projected_daily_output_usd_per_ths, facility_name,
  facility_country, uptime_percent, description, specs, image_path, gallery,
  status, featured, sort_order, is_demo, created_by)
  on public.mining_machines to authenticated;
grant update (slug, name, manufacturer, model, algorithm, capacity_ths,
  power_watts, unit_price_usd_per_ths_day, minimum_rental_ths,
  minimum_duration_days, projected_daily_output_usd_per_ths, facility_name,
  facility_country, uptime_percent, description, specs, image_path, gallery,
  status, featured, sort_order, is_demo)
  on public.mining_machines to authenticated;

-- referral codes: owning admin with customers.manage manages codes.
grant insert (admin_id, code, label, max_uses, status, created_by)
  on public.referral_codes to authenticated;
grant update (label, max_uses, status)
  on public.referral_codes to authenticated;

-- maintenance windows: operations admins.
grant insert, update, delete on public.maintenance_windows to authenticated;

-- payout methods: customer self-service.
grant insert, update, delete on public.payout_methods to authenticated;

-- notifications: read_at only.
grant update (read_at) on public.notifications to authenticated;

-- support tickets: customers open; staff update status/assignment.
grant insert on public.support_tickets to authenticated;
grant update (status, assigned_to, last_message_at)
  on public.support_tickets to authenticated;
alter table public.support_tickets
  alter column ticket_number set default app_private.next_ticket_number();
grant usage, select on sequence public.support_ticket_number_seq to authenticated;

-- ticket messages: insert only.
grant insert (ticket_id, author_id, author_role, body, attachment_path, is_internal)
  on public.ticket_messages to authenticated;

-- activity events: insert-only for the acting user.
grant insert (actor_id, customer_id, admin_id, event_type, metadata, ip, user_agent)
  on public.activity_events to authenticated;

-- contact messages: anyone can write; support reads/replies.
grant insert (name, email, subject, message) on public.contact_messages
  to anon, authenticated;
grant update (status, handled_by) on public.contact_messages to authenticated;

/* ================================================================== */
/* RLS enable                                                         */
/* ================================================================== */

alter table public.profiles enable row level security;
alter table public.referral_codes enable row level security;
alter table public.admin_invites enable row level security;
alter table public.mining_machines enable row level security;
alter table public.maintenance_windows enable row level security;
alter table public.wallets enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.mining_contracts enable row level security;
alter table public.mining_accruals enable row level security;
alter table public.deposits enable row level security;
alter table public.withdrawals enable row level security;
alter table public.payout_methods enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.activity_events enable row level security;
alter table public.security_events enable row level security;
alter table public.audit_logs enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.system_settings enable row level security;
alter table public.contact_messages enable row level security;

/* ================================================================== */
/* profiles                                                           */
/* ================================================================== */

create policy profiles_select on public.profiles
  for select to authenticated
  using (app_private.can_access_customer(id));

create policy profiles_update on public.profiles
  for update to authenticated
  using (
    id = (select auth.uid())
    or (
      app_private.is_staff()
      and app_private.manages_customer(id)
      and app_private.has_permission('customers.manage')
    )
  )
  with check (
    id = (select auth.uid())
    or (
      app_private.is_staff()
      and app_private.manages_customer(id)
      and app_private.has_permission('customers.manage')
    )
  );

/* ================================================================== */
/* referral_codes                                                     */
/* ================================================================== */

create policy referral_codes_select on public.referral_codes
  for select to authenticated
  using (admin_id = (select auth.uid()) or app_private.is_super_admin());

create policy referral_codes_insert on public.referral_codes
  for insert to authenticated
  with check (
    app_private.is_super_admin()
    or (
      admin_id = (select auth.uid())
      and app_private.has_permission('customers.manage')
    )
  );

create policy referral_codes_update on public.referral_codes
  for update to authenticated
  using (
    app_private.is_super_admin()
    or (
      admin_id = (select auth.uid())
      and app_private.has_permission('customers.manage')
    )
  )
  with check (
    app_private.is_super_admin()
    or (
      admin_id = (select auth.uid())
      and app_private.has_permission('customers.manage')
    )
  );

/* ================================================================== */
/* admin_invites                                                      */
/* ================================================================== */

create policy admin_invites_select on public.admin_invites
  for select to authenticated
  using (app_private.is_super_admin() and app_private.has_permission('admins.manage'));

/* ================================================================== */
/* mining_machines                                                    */
/* ================================================================== */

create policy machines_public_read on public.mining_machines
  for select to anon, authenticated
  using (status = 'active');

create policy machines_staff_read on public.mining_machines
  for select to authenticated
  using (app_private.has_permission('machines.view'));

create policy machines_staff_insert on public.mining_machines
  for insert to authenticated
  with check (app_private.has_permission('machines.manage'));

create policy machines_staff_update on public.mining_machines
  for update to authenticated
  using (app_private.has_permission('machines.manage'))
  with check (app_private.has_permission('machines.manage'));

/* ================================================================== */
/* maintenance_windows                                                */
/* ================================================================== */

create policy maintenance_windows_read on public.maintenance_windows
  for select to authenticated
  using (app_private.has_permission('operations.view'));

create policy maintenance_windows_manage on public.maintenance_windows
  for all to authenticated
  using (app_private.has_permission('machines.manage'))
  with check (app_private.has_permission('machines.manage'));

/* ================================================================== */
/* Financial tables: read only through RLS, write only through RPCs   */
/* ================================================================== */

create policy wallets_select on public.wallets
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy ledger_entries_select on public.ledger_entries
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy contracts_select on public.mining_contracts
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy accruals_select on public.mining_accruals
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy deposits_select on public.deposits
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy withdrawals_select on public.withdrawals
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

/* ================================================================== */
/* payout_methods                                                     */
/* ================================================================== */

create policy payout_methods_own on public.payout_methods
  for all to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

/* ================================================================== */
/* notifications                                                      */
/* ================================================================== */

create policy notifications_select on public.notifications
  for select to authenticated
  using (app_private.can_access_customer(customer_id));

create policy notifications_mark_read on public.notifications
  for update to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

/* ================================================================== */
/* support_tickets                                                    */
/* ================================================================== */

create policy tickets_select on public.support_tickets
  for select to authenticated
  using (
    customer_id = (select auth.uid())
    or (
      app_private.manages_customer(customer_id)
      and app_private.has_permission('support.view')
    )
  );

create policy tickets_customer_insert on public.support_tickets
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and status = 'open'
    and admin_id = (
      select p.admin_id from public.profiles p where p.id = (select auth.uid())
    )
  );

create policy tickets_staff_update on public.support_tickets
  for update to authenticated
  using (
    app_private.is_staff()
    and app_private.manages_customer(customer_id)
    and app_private.has_permission('support.manage')
  )
  with check (
    app_private.is_staff()
    and app_private.manages_customer(customer_id)
    and app_private.has_permission('support.manage')
  );

/* ================================================================== */
/* ticket_messages                                                    */
/* ================================================================== */

create policy ticket_messages_select on public.ticket_messages
  for select to authenticated
  using (
    exists (
      select 1
      from public.support_tickets t
      where t.id = ticket_id
        and (
          t.customer_id = (select auth.uid())
          or (
            app_private.manages_customer(t.customer_id)
            and app_private.has_permission('support.view')
          )
        )
        and (not is_internal or (app_private.is_staff() and app_private.has_permission('support.view')))
    )
  );

create policy ticket_messages_insert on public.ticket_messages
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1
      from public.support_tickets t
      where t.id = ticket_id
        and (
          (
            t.customer_id = (select auth.uid())
            and author_role = 'customer'
            and not is_internal
          )
          or (
            app_private.manages_customer(t.customer_id)
            and app_private.has_permission('support.manage')
            and author_role <> 'customer'
          )
        )
    )
  );

/* ================================================================== */
/* activity_events                                                    */
/* ================================================================== */

create policy activity_events_own_read on public.activity_events
  for select to authenticated
  using (
    customer_id = (select auth.uid())
    or actor_id = (select auth.uid())
  );

create policy activity_events_staff_read on public.activity_events
  for select to authenticated
  using (
    app_private.has_permission('logs.view')
    and (
      app_private.is_super_admin()
      or admin_id = (select auth.uid())
    )
  );

create policy activity_events_insert on public.activity_events
  for insert to authenticated
  with check (
    actor_id = (select auth.uid())
    and (
      customer_id = (select auth.uid())
      or app_private.manages_customer(customer_id)
      or (customer_id is null and app_private.is_staff())
    )
  );

/* ================================================================== */
/* security_events                                                    */
/* ================================================================== */

create policy security_events_read on public.security_events
  for select to authenticated
  using (app_private.has_permission('security.view'));

/* ================================================================== */
/* audit_logs                                                         */
/* ================================================================== */

create policy audit_logs_read on public.audit_logs
  for select to authenticated
  using (
    app_private.is_super_admin()
    or (
      app_private.has_permission('audit.view')
      and (
        actor_id = (select auth.uid())
        or app_private.current_app_role() = 'compliance'
      )
    )
  );

/* ================================================================== */
/* permissions / role_permissions                                     */
/* ================================================================== */

create policy permissions_read on public.permissions
  for select to authenticated
  using (app_private.is_staff());

create policy role_permissions_read on public.role_permissions
  for select to authenticated
  using (app_private.is_staff());

/* ================================================================== */
/* system_settings                                                    */
/* ================================================================== */

create policy system_settings_read on public.system_settings
  for select to authenticated
  using (is_public or app_private.has_permission('settings.view'));

/* ================================================================== */
/* contact_messages                                                   */
/* ================================================================== */

create policy contact_messages_insert on public.contact_messages
  for insert to anon, authenticated
  with check (true);

create policy contact_messages_read on public.contact_messages
  for select to authenticated
  using (app_private.has_permission('support.view'));

create policy contact_messages_update on public.contact_messages
  for update to authenticated
  using (app_private.has_permission('support.manage'))
  with check (app_private.has_permission('support.manage'));

/* ================================================================== */
/* Execute grants: app_private                                        */
/* ================================================================== */

revoke all on all functions in schema app_private from public, anon, authenticated;

grant execute on all functions in schema app_private to service_role;

grant execute on function app_private.current_app_role() to authenticated;
grant execute on function app_private.is_super_admin() to authenticated;
grant execute on function app_private.is_staff() to authenticated;
grant execute on function app_private.has_permission(text) to authenticated;
grant execute on function app_private.manages_customer(uuid) to authenticated;
grant execute on function app_private.can_access_customer(uuid) to authenticated;
grant execute on function app_private.next_ticket_number() to authenticated;

/* ================================================================== */
/* Execute grants: public RPCs                                        */
/* ================================================================== */

revoke all on all functions in schema public from public, anon, authenticated;

-- Signup validation runs before a session exists.
grant execute on function public.validate_referral_code(text)
  to anon, authenticated, service_role;

-- Login failure recording is allowed before a session exists.
grant execute on function public.record_security_event(
  public.security_event_type, extensions.citext, jsonb
) to anon, authenticated, service_role;

grant execute on function public.create_referral_code(uuid, text, integer)
  to authenticated, service_role;
grant execute on function public.invite_admin(extensions.citext, public.app_role)
  to authenticated, service_role;
grant execute on function public.reassign_customer(uuid, uuid)
  to authenticated, service_role;
grant execute on function public.deactivate_admin(uuid, uuid)
  to authenticated, service_role;
grant execute on function public.purchase_contract(uuid, numeric, integer, text)
  to authenticated, service_role;
grant execute on function public.cancel_contract(uuid, text)
  to authenticated, service_role;
grant execute on function public.create_deposit(
  public.payment_method, numeric, public.crypto_asset, text, text, text, text
) to authenticated, service_role;
grant execute on function public.review_deposit(uuid, text, text)
  to authenticated, service_role;
grant execute on function public.request_withdrawal(
  public.payment_method, numeric, jsonb, uuid
) to authenticated, service_role;
grant execute on function public.review_withdrawal(uuid, text, text, text)
  to authenticated, service_role;
grant execute on function public.cancel_withdrawal(uuid)
  to authenticated, service_role;
grant execute on function public.get_payment_instructions()
  to authenticated, service_role;
grant execute on function public.get_customer_dashboard()
  to authenticated, service_role;
grant execute on function public.get_admin_overview(uuid)
  to authenticated, service_role;
grant execute on function public.get_financial_report(date, date, uuid)
  to authenticated, service_role;
grant execute on function public.list_staff()
  to authenticated, service_role;
grant execute on function public.mark_notifications_read(uuid[])
  to authenticated, service_role;
grant execute on function public.record_activity(text, jsonb)
  to authenticated, service_role;

-- Cron / service-role only. handle_new_user, handle_user_confirmed and
-- handle_user_updated fire as triggers and need no API execute grant.
grant execute on function public.accrue_contract(uuid, timestamptz)
  to service_role;
grant execute on function public.accrue_all_contracts(timestamptz)
  to service_role;
