# MineCore - Supabase backend

`seed.db` is the database bootstrap for MineCore. It is one idempotent SQL
file for the Supabase SQL Editor. It creates all tables, functions, row-level
security, the storage buckets and the seed data. All table names start with
`minecore_`.

Auth is self-hosted in the database. The app does **not** use Supabase Auth.

## Apply in Supabase (hosted)

1. Open your project -> **SQL Editor** -> **New query**.
2. Paste the whole content of `seed.db` and run it. Re-running it is safe.
3. Copy the keys from **Project Settings -> API** into `.env.local`:

```bash
DEMO_MODE=false
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service_role key>   # server-only, never NEXT_PUBLIC_
NEXT_PUBLIC_APP_URL=https://<your-domain>

# Email sender for verification and reset codes (pick one)
EMAIL_PROVIDER=brevo
BREVO_API_KEY=<brevo key>     # free: 300 emails/day (about 9,000/month)
# or
# EMAIL_PROVIDER=resend
# RESEND_API_KEY=<resend key> # free: 3,000 emails/month
EMAIL_FROM=MineCore <noreply@minecore.io>
```

With no email key, codes are written to the server log (preview mode).

## Starter accounts

| Email | Name | Role | Referral code |
|---|---|---|---|
| `super@minecore.io` | Adaeze Nwosu | `super_admin` | `MC-ROOT-0001` |
| `admin@minecore.io` | Tunde Bakare | `operations_admin` | `MC-GOLD-4821` |

Password for both: `MineCore#2026`. Change these before going live.

Customers register only through a referral link (`/r/<CODE>` ->
`/register?ref=<CODE>`) or with a referral code.

## What `seed.db` creates

### Tables (26, all `minecore_*`)

- Auth: `minecore_profiles`, `minecore_sessions`, `minecore_email_codes`,
  `minecore_login_events`, `minecore_legal_documents`,
  `minecore_terms_acceptances`
- Catalog: `minecore_machines`, `minecore_maintenance_windows`
- Finance: `minecore_wallets`, `minecore_ledger_entries`,
  `minecore_contracts`, `minecore_mining_records`, `minecore_deposits`,
  `minecore_withdrawals`, `minecore_payout_methods`, `minecore_transactions`
- Comms: `minecore_notifications`, `minecore_support_tickets`,
  `minecore_ticket_messages`, `minecore_contact_messages`
- Governance: `minecore_permissions`, `minecore_role_permissions`,
  `minecore_system_settings`, `minecore_activity_events`,
  `minecore_security_events`, `minecore_audit_logs`

### Functions

- Auth: `minecore_auth_get_user`, `minecore_auth_get_user_by_referral`,
  `minecore_auth_get_admin_by_id`, `minecore_auth_register_customer`,
  `minecore_auth_record_terms`, `minecore_auth_issue_code`,
  `minecore_auth_consume_code`, `minecore_auth_set_password`,
  `minecore_auth_login_failed`, `minecore_auth_login_success`,
  `minecore_auth_create_session`, `minecore_auth_get_session`,
  `minecore_auth_revoke_session`, `minecore_auth_revoke_all_sessions`
- Wallet: `minecore_ensure_wallet`, `minecore_wallet_credit`,
  `minecore_wallet_hold`, `minecore_wallet_release`,
  `minecore_wallet_settle`, `minecore_debit_available`
- Finance: `minecore_create_deposit`, `minecore_review_deposit`,
  `minecore_request_withdrawal`, `minecore_review_withdrawal`,
  `minecore_purchase_contract`, `minecore_accrue_contract`,
  `minecore_accrue_all_contracts`, `minecore_expire_contracts`,
  `minecore_process_subscriptions`, `minecore_cancel_contract`,
  `minecore_post_adjustment`

View: `minecore_v_customer_summary`.

### Storage buckets

- `minecore-avatars` (public read, 2 MB)
- `minecore-machine-images` (public read, 5 MB)
- `minecore-deposit-proofs` (private, 5 MB)
- `minecore-ticket-attachments` (private, 5 MB)

### Seed data

Permissions, role matrix, system settings, 3 legal documents (Terms of
Service, Privacy Policy, Mining Risk Disclosure), 8 mining machines and the
2 admin accounts above.

## Security model

- RLS is enabled on every `minecore_*` table. Public API roles (`anon`,
  `authenticated`) have no table access. The app uses the `service_role` key
  on the server only.
- Passwords use the Node scrypt format `scrypt$16384$8$1$<saltHex>$<keyHex>`.
- Email codes and session tokens are stored as SHA-256 hex only.
- Sign up must tick the Terms and Conditions checkbox. The accepted document
  and version are stored in `minecore_terms_acceptances`.

## Test

```bash
node scripts/test-seed-db.mjs
```

This runs `seed.db` in PGlite (Postgres in WebAssembly, no Docker). The last
run passed 68 checks: schema, auth, terms acceptance, deposit, withdrawal,
purchase, subscription, subscription expiry and RLS.

## Older files in this folder

`migrations/`, `seed.sql`, `tests/rls.sql` and `config.toml` are the earlier
Supabase Auth design. They are kept for reference only. Do not apply them on
top of `seed.db`; use `seed.db`.

## Before accepting real money

- [ ] Change the starter admin passwords.
- [ ] Replace every `DEMO-*` deposit address / bank detail in
      `minecore_system_settings` (key `payment.deposit_instructions`).
- [ ] Set the fee and limit settings and set `platform.demo_mode` to `false`.
- [ ] Run `node scripts/test-seed-db.mjs` and a manual test in the Supabase
      SQL Editor.
- [ ] Confirm which app actions run in Supabase mode. Auth, the contact form
      and the admin support contact list use the database. Other admin and
      customer actions still use the demo backend.
- [ ] Keep the service-role key server-only.
