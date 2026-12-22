-- 20261220001000_triggers.sql
-- Table triggers. auth.users triggers live at the end of the RPCs migration
-- because they call public.handle_new_user() / handle_user_confirmed() /
-- handle_user_updated(), which are created there.
-- Source: docs/ARCHITECTURE.md sections 10, 5.18, 7.

/* updated_at ---------------------------------------------------------- */

create trigger profiles_updated_at before update on public.profiles
  for each row execute function app_private.set_updated_at();
create trigger referral_codes_updated_at before update on public.referral_codes
  for each row execute function app_private.set_updated_at();
create trigger machines_updated_at before update on public.mining_machines
  for each row execute function app_private.set_updated_at();
create trigger contracts_updated_at before update on public.mining_contracts
  for each row execute function app_private.set_updated_at();
create trigger deposits_updated_at before update on public.deposits
  for each row execute function app_private.set_updated_at();
create trigger withdrawals_updated_at before update on public.withdrawals
  for each row execute function app_private.set_updated_at();
create trigger payout_methods_updated_at before update on public.payout_methods
  for each row execute function app_private.set_updated_at();
create trigger tickets_updated_at before update on public.support_tickets
  for each row execute function app_private.set_updated_at();
create trigger settings_updated_at before update on public.system_settings
  for each row execute function app_private.set_updated_at();

/* admin scope sync ---------------------------------------------------- */
-- wallets is intentionally excluded: it has no admin_id column and is only
-- reachable through customer_id RLS.

create trigger contracts_sync_admin before insert or update of customer_id on public.mining_contracts
  for each row execute function app_private.sync_customer_admin();
create trigger accruals_sync_admin before insert or update of customer_id on public.mining_accruals
  for each row execute function app_private.sync_customer_admin();
create trigger ledger_sync_admin before insert or update of customer_id on public.ledger_entries
  for each row execute function app_private.sync_customer_admin();
create trigger deposits_sync_admin before insert or update of customer_id on public.deposits
  for each row execute function app_private.sync_customer_admin();
create trigger withdrawals_sync_admin before insert or update of customer_id on public.withdrawals
  for each row execute function app_private.sync_customer_admin();
create trigger payout_methods_sync_admin before insert or update of customer_id on public.payout_methods
  for each row execute function app_private.sync_customer_admin();
create trigger notifications_sync_admin before insert or update of customer_id on public.notifications
  for each row execute function app_private.sync_customer_admin();
create trigger tickets_sync_admin before insert or update of customer_id on public.support_tickets
  for each row execute function app_private.sync_customer_admin();
create trigger activity_sync_admin before insert or update of customer_id on public.activity_events
  for each row execute function app_private.sync_customer_admin();

/* profile guard ------------------------------------------------------- */

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function app_private.guard_profile_update();

/* append-only enforcement --------------------------------------------- */

create trigger audit_logs_no_update
  before update or delete on public.audit_logs
  for each row execute function app_private.block_mutation();
create trigger ledger_entries_no_update
  before update or delete on public.ledger_entries
  for each row execute function app_private.block_mutation();

/* row audit ----------------------------------------------------------- */

create trigger profiles_audit after insert or update or delete on public.profiles
  for each row execute function app_private.audit_row();
create trigger referral_codes_audit after insert or update or delete on public.referral_codes
  for each row execute function app_private.audit_row();
create trigger admin_invites_audit after insert or update or delete on public.admin_invites
  for each row execute function app_private.audit_row();
create trigger machines_audit after insert or update or delete on public.mining_machines
  for each row execute function app_private.audit_row();
create trigger maintenance_windows_audit after insert or update or delete on public.maintenance_windows
  for each row execute function app_private.audit_row();
create trigger contracts_audit after insert or update or delete on public.mining_contracts
  for each row execute function app_private.audit_row();
create trigger deposits_audit after insert or update or delete on public.deposits
  for each row execute function app_private.audit_row();
create trigger withdrawals_audit after insert or update or delete on public.withdrawals
  for each row execute function app_private.audit_row();
create trigger role_permissions_audit after insert or update or delete on public.role_permissions
  for each row execute function app_private.audit_row();
create trigger system_settings_audit after insert or update or delete on public.system_settings
  for each row execute function app_private.audit_row();

/* customer status notifications --------------------------------------- */

create trigger deposits_notify_status after update of status on public.deposits
  for each row execute function app_private.notify_status_change();
create trigger withdrawals_notify_status after update of status on public.withdrawals
  for each row execute function app_private.notify_status_change();
create trigger tickets_notify_status after update of status on public.support_tickets
  for each row execute function app_private.notify_status_change();
