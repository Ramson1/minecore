-- 20261220000200_enums.sql
-- Enumerated types. Source of truth: docs/ARCHITECTURE.md section 3.

create type public.app_role as enum (
  'customer',
  'super_admin',
  'finance_admin',
  'operations_admin',
  'support',          -- UI label: Customer Support
  'compliance',       -- UI label: Compliance Officer
  'analyst'           -- UI label: Read-only Analyst
);

create type public.user_status as enum (
  'pending_verification',
  'active',
  'restricted',
  'suspended',
  'closed'
);

create type public.referral_code_status as enum ('active', 'paused', 'revoked');

-- `active` means the machine is offered for rent. Availability is derived from
-- capacity: active and rented_ths < capacity_ths. "Fully rented" is a UI state.
create type public.machine_status as enum (
  'draft',
  'active',
  'inactive',
  'maintenance',
  'retired'
);

create type public.contract_status as enum (
  'pending',
  'active',
  'suspended',
  'completed',
  'cancelled',
  'expired'
);

create type public.deposit_status as enum (
  'pending',
  'processing',
  'confirmed',
  'failed',
  'rejected'
);

create type public.withdrawal_status as enum (
  'pending',
  'verification_required',
  'approved',
  'processing',
  'completed',
  'rejected',
  'cancelled'
);

create type public.payment_method as enum ('crypto', 'bank_transfer');

-- USD is the accounting currency of wallets (not a crypto asset).
create type public.crypto_asset as enum (
  'BTC', 'ETH', 'USDT', 'USDC', 'LTC', 'DOGE', 'KAS', 'ETC', 'BNB'
);

create type public.ledger_bucket as enum ('available', 'pending');

create type public.ledger_entry_type as enum (
  'deposit',
  'withdrawal',
  'withdrawal_reversal',
  'contract_purchase',
  'contract_refund',
  'mining_earning',
  'fee',
  'adjustment',
  'bonus'
);

create type public.ticket_status as enum (
  'open',
  'awaiting_customer',
  'awaiting_staff',
  'resolved',
  'closed'
);

create type public.ticket_priority as enum ('low', 'medium', 'high', 'urgent');

create type public.notification_type as enum (
  'system',
  'contract',
  'deposit',
  'withdrawal',
  'security',
  'support',
  'mining',
  'announcement'
);

create type public.invite_status as enum ('pending', 'accepted', 'revoked', 'expired');

create type public.audit_action as enum (
  'create',
  'update',
  'delete',
  'approve',
  'reject',
  'login',
  'logout',
  'export',
  'role_change',
  'settings_change',
  'status_change',
  'reassign'
);

create type public.security_event_type as enum (
  'login_success',
  'login_failed',
  'password_reset_requested',
  'password_reset_completed',
  'otp_failed',
  'rate_limited',
  'session_revoked',
  'suspicious_activity'
);
