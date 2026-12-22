"use client";

import { useActionState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Save,
  Send,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";

import { SubmitButton } from "@/components/controls";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui";
import {
  addBankAccountAction,
  addPayoutAddressAction,
  changePasswordAction,
  createTicketAction,
  replyTicketAction,
  toggleTwoFactorAction,
  updateNotificationPrefsAction,
  updateProfileAction,
  type FormState,
} from "@/lib/actions/customer";
import { TICKET_PRIORITIES, statusLabel } from "@/lib/constants";
import type { NotificationPrefs, Profile } from "@/lib/types";

const COUNTRIES = [
  "Nigeria",
  "Ghana",
  "Kenya",
  "South Africa",
  "United Kingdom",
  "United States",
  "Canada",
  "United Arab Emirates",
  "Germany",
  "India",
  "Other",
];

const CURRENCIES = ["USD", "NGN", "GHS", "KES", "ZAR", "GBP", "EUR", "CAD", "AED"];

const ADDRESS_NETWORKS = [
  "Bitcoin",
  "Ethereum (ERC-20)",
  "Tron (TRC-20)",
  "BNB Smart Chain (BEP-20)",
  "Litecoin",
  "Dogecoin",
  "Kaspa",
  "Ethereum Classic",
];

const TICKET_CATEGORIES = [
  "General",
  "Deposits",
  "Withdrawals",
  "Contracts & rentals",
  "Mining performance",
  "Account & security",
  "KYC verification",
];

function StateMessage({ state }: { state: FormState }) {
  if (!state || !state.message) return <>{null}</>;
  return (
    <Alert tone={state.ok ? "success" : "error"} icon={state.ok ? CheckCircle2 : AlertTriangle}>
      {state.message}
    </Alert>
  );
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction] = useActionState<FormState, FormData>(updateProfileAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="pf-name" error={fe.fullName} hint="Shown on contracts and support tickets." required>
          <Input id="pf-name" name="fullName" defaultValue={profile.fullName} autoComplete="name" invalid={Boolean(fe.fullName)} required />
        </Field>
        <Field label="Email address" htmlFor="pf-email" hint="Contact support to change the email on your account.">
          <Input id="pf-email" type="email" defaultValue={profile.email} disabled readOnly className="bg-[#f1f4f8]" />
        </Field>
        <Field label="Phone number" htmlFor="pf-phone" error={fe.phone} required>
          <Input id="pf-phone" name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" invalid={Boolean(fe.phone)} required />
        </Field>
        <Field label="Country of residence" htmlFor="pf-country" error={fe.country} required>
          <Select id="pf-country" name="country" defaultValue={profile.country} invalid={Boolean(fe.country)}>
            {!COUNTRIES.includes(profile.country) && <option value={profile.country}>{profile.country}</option>}
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Saving…">
          <Save className="h-4 w-4" /> Save profile
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Notification preferences                                            */
/* ------------------------------------------------------------------ */

export function NotificationPrefsForm({ prefs }: { prefs: NotificationPrefs }) {
  const [state, formAction] = useActionState<FormState, FormData>(updateNotificationPrefsAction, null);
  const rows: Array<{ name: keyof NotificationPrefs; label: string; description: string }> = [
    { name: "emailDeposits", label: "Deposit updates", description: "Confirmations, rejections and credits." },
    { name: "emailWithdrawals", label: "Withdrawal updates", description: "Approval, verification requests and payouts." },
    { name: "emailMining", label: "Mining output summaries", description: "Daily and weekly estimated output reports." },
    { name: "emailContract", label: "Contract lifecycle", description: "Start, renewal, suspension and expiry notices." },
    { name: "productUpdates", label: "Product & fleet updates", description: "New machines and platform feature announcements." },
  ];
  return (
    <form action={formAction} className="space-y-1">
      <StateMessage state={state} />
      <div className="divide-y divide-line">
        {rows.map((r) => (
          <label key={r.name} className="flex cursor-pointer items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-1">
            <span>
              <span className="block text-[13.5px] font-semibold text-ink">{r.label}</span>
              <span className="mt-0.5 block text-[12.5px] text-muted-strong">{r.description}</span>
            </span>
            <input
              type="checkbox"
              name={r.name}
              defaultChecked={prefs[r.name]}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md border-[#c3cedb] accent-[#174b78]"
            />
          </label>
        ))}
      </div>
      <div className="flex justify-end pt-2">
        <SubmitButton variant="primary" pendingText="Saving…">
          <Save className="h-4 w-4" /> Save preferences
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Two-factor                                                          */
/* ------------------------------------------------------------------ */

export function TwoFactorForm({ enabled, demo }: { enabled: boolean; demo: boolean }) {
  const [state, formAction] = useActionState<FormState, FormData>(toggleTwoFactorAction, null);
  const fe = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            enabled ? "bg-[#ecf8f2] text-[#0f6a46]" : "bg-[#f4f7fa] text-muted-strong"
          }`}
        >
          {enabled ? <ShieldCheck className="h-5 w-5" /> : <ShieldOff className="h-5 w-5" />}
        </span>
        <div>
          <p className="text-[14px] font-bold text-ink">
            2FA is {enabled ? "enabled" : "disabled"} on your account
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-strong">
            {enabled
              ? "Withdrawal requests and sensitive security changes require a 6-digit security code."
              : "Add a second step to withdrawal requests and security-sensitive changes."}
          </p>
        </div>
        <span
          className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
            enabled ? "bg-[#ecf8f2] text-[#0f6a46] ring-[#b7e2cd]" : "bg-[#f4f7fa] text-muted-strong ring-line"
          }`}
        >
          {enabled ? "On" : "Off"}
        </span>
      </div>

      <StateMessage state={state} />

      <input type="hidden" name="enable" value={enabled ? "false" : "true"} />

      {!enabled && (
        <Field
          label="Confirm with a 6-digit code"
          htmlFor="tf-code"
          error={fe.code}
          hint={demo ? "Demo mode: enter 123456 to enable two-factor authentication." : "Enter the 6-digit code sent to your email."}
        >
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
            <Input
              id="tf-code"
              name="code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              className="!pl-10 font-mono tracking-[0.35em]"
            />
          </div>
        </Field>
      )}

      {enabled ? (
        <SubmitButton variant="dangerSoft" pendingText="Updating…">
          <ShieldOff className="h-4 w-4" /> Turn off 2FA
        </SubmitButton>
      ) : (
        <SubmitButton variant="primary" pendingText="Enabling…">
          <ShieldCheck className="h-4 w-4" /> Enable 2FA
        </SubmitButton>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Password                                                            */
/* ------------------------------------------------------------------ */

export function PasswordForm() {
  const [state, formAction] = useActionState<FormState, FormData>(changePasswordAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <Field label="Current password" htmlFor="pw-current" error={fe.currentPassword} required>
        <Input id="pw-current" name="currentPassword" type="password" autoComplete="current-password" invalid={Boolean(fe.currentPassword)} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" htmlFor="pw-new" error={fe.newPassword} hint="At least 8 characters with a letter and a number." required>
          <Input id="pw-new" name="newPassword" type="password" autoComplete="new-password" invalid={Boolean(fe.newPassword)} required />
        </Field>
        <Field label="Confirm new password" htmlFor="pw-confirm" error={fe.confirmPassword} required>
          <Input id="pw-confirm" name="confirmPassword" type="password" autoComplete="new-password" invalid={Boolean(fe.confirmPassword)} required />
        </Field>
      </div>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Updating…">
          <KeyRound className="h-4 w-4" /> Update password
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Payment methods                                                     */
/* ------------------------------------------------------------------ */

export function BankAccountForm() {
  const [state, formAction] = useActionState<FormState, FormData>(addBankAccountAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bank name" htmlFor="ba-bank" error={fe.bankName} required>
          <Input id="ba-bank" name="bankName" placeholder="e.g. Zenith Bank" invalid={Boolean(fe.bankName)} required />
        </Field>
        <Field label="Account holder name" htmlFor="ba-name" error={fe.accountName} required>
          <Input id="ba-name" name="accountName" placeholder="As it appears on the account" invalid={Boolean(fe.accountName)} required />
        </Field>
        <Field label="Account number" htmlFor="ba-number" error={fe.accountNumber} required>
          <Input id="ba-number" name="accountNumber" inputMode="numeric" placeholder="0123456789" invalid={Boolean(fe.accountNumber)} className="font-mono" required />
        </Field>
        <Field label="Account currency" htmlFor="ba-currency" required>
          <Select id="ba-currency" name="currency" defaultValue="USD">
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex justify-end">
        <SubmitButton variant="outline" pendingText="Saving…">
          <Save className="h-4 w-4" /> Add bank account
        </SubmitButton>
      </div>
    </form>
  );
}

export function PayoutAddressForm({ defaultCoin = "BTC" }: { defaultCoin?: string }) {
  const [state, formAction] = useActionState<FormState, FormData>(addPayoutAddressAction, null);
  const fe = state?.fieldErrors ?? {};
  const coinOptions = Array.from(new Set(["BTC", "ETH", "USDT", "USDC", "LTC", "BNB", "KAS", defaultCoin]));
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Asset" htmlFor="pa-coin" required>
          <Select id="pa-coin" name="coin" defaultValue={defaultCoin}>
            {coinOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Network" htmlFor="pa-network" error={fe.network} required>
          <Select id="pa-network" name="network" defaultValue="Bitcoin" invalid={Boolean(fe.network)}>
            {ADDRESS_NETWORKS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Wallet address" htmlFor="pa-address" error={fe.address} required>
        <Input id="pa-address" name="address" placeholder="Paste the wallet address" spellCheck={false} invalid={Boolean(fe.address)} className="font-mono text-[13px]" required />
      </Field>
      <Field label="Label" htmlFor="pa-label" hint="Only visible to you, e.g. 'Treasury BTC'.">
        <Input id="pa-label" name="label" placeholder="Saved address" />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="outline" pendingText="Saving…">
          <Save className="h-4 w-4" /> Save address
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Support tickets                                                     */
/* ------------------------------------------------------------------ */

export function TicketCreateForm() {
  const [state, formAction] = useActionState<FormState, FormData>(createTicketAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <Field label="Subject" htmlFor="tk-subject" error={fe.subject} required>
        <Input id="tk-subject" name="subject" placeholder="Briefly describe the issue" invalid={Boolean(fe.subject)} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="tk-cat" required>
          <Select id="tk-cat" name="category" defaultValue="General">
            {TICKET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="tk-priority" required>
          <Select id="tk-priority" name="priority" defaultValue="medium">
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {statusLabel(p)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Message" htmlFor="tk-message" error={fe.message} hint="Include reference numbers, dates and what you expected to happen." required>
        <Textarea id="tk-message" name="message" rows={5} placeholder="Tell our support team what you need help with…" invalid={Boolean(fe.message)} required />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Opening ticket…">
          <Send className="h-4 w-4" /> Open ticket <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      </div>
    </form>
  );
}

export function TicketReplyForm({ ticketId, disabled }: { ticketId: string; disabled?: boolean }) {
  const [state, formAction] = useActionState<FormState, FormData>(replyTicketAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticketId} />
      <StateMessage state={state} />
      <Field label="Add a reply" htmlFor={`reply-${ticketId}`} error={fe.message}>
        <Textarea
          id={`reply-${ticketId}`}
          name="message"
          rows={3}
          placeholder={disabled ? "This ticket is closed. Open a new ticket to continue." : "Write your reply…"}
          disabled={disabled}
          invalid={Boolean(fe.message)}
          className="!min-h-[92px]"
        />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Sending…" disabled={disabled}>
          <Send className="h-4 w-4" /> Send reply <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      </div>
    </form>
  );
}
