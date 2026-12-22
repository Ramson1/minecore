"use client";

import { useActionState } from "react";
import {
  AlertTriangle,
  Ban,
  BellRing,
  CheckCircle2,
  CircleDollarSign,
  KeyRound,
  Play,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

import { SubmitButton } from "@/components/controls";
import { Alert, Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import {
  createAdminAction,
  postAdjustmentAction,
  rejectDepositAction,
  replyTicketAdminAction,
  saveMachineAction,
  saveRolePermissionsAction,
  saveSettingsAction,
  sendNotificationAction,
  setContractStatusAction,
  setCustomerStatusAction,
  updateAdminAction,
  updateNetworkAction,
  updateWithdrawalAction,
  type AdminState,
} from "@/lib/actions/admin";
import {
  ADMIN_ROLES,
  COINS,
  MACHINE_CATEGORIES,
  MACHINE_STATUSES,
  PERMISSIONS,
  ROLE_DESCRIPTIONS,
  TICKET_STATUSES,
  USER_STATUSES,
  roleLabel,
  statusLabel,
} from "@/lib/constants";
import type {
  AdminRole,
  Machine,
  NetworkConfig,
  PlatformSettings,
  Profile,
  RoleDef,
  SupportTicket,
  UserStatus,
  Withdrawal,
} from "@/lib/types";

function StateMessage({ state }: { state: AdminState }) {
  if (!state || !state.message) return null;
  return (
    <Alert tone={state.ok ? "success" : "error"} icon={state.ok ? CheckCircle2 : AlertTriangle}>
      {state.message}
    </Alert>
  );
}

/* ------------------------------------------------------------------ */
/* Machines                                                             */
/* ------------------------------------------------------------------ */

const ART_OPTIONS = [
  { value: "air", label: "Air-cooled rack unit" },
  { value: "hydro", label: "Hydro-cooled container" },
  { value: "compact", label: "Compact home unit" },
  { value: "rack", label: "Immersion rack" },
];

export function MachineForm({ machine }: { machine?: Machine }) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveMachineAction, null);
  const fe = state?.fieldErrors ?? {};
  const m = machine;

  return (
    <form action={formAction} className="space-y-6">
      {m && <input type="hidden" name="id" value={m.id} />}
      <StateMessage state={state} />

      <section>
        <h3 className="mb-3 font-display text-[14.5px] font-bold text-ink">Identity</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Machine name" htmlFor="mf-name" error={fe.name} required>
            <Input id="mf-name" name="name" defaultValue={m?.name ?? ""} placeholder="e.g. Atlas S21 Pro" invalid={Boolean(fe.name)} required />
          </Field>
          <Field label="Series" htmlFor="mf-series" hint="Shown as the family label on catalog cards.">
            <Input id="mf-series" name="series" defaultValue={m?.series ?? "MineCore Series"} />
          </Field>
          <Field label="URL slug" htmlFor="mf-slug" error={fe.slug} hint="Leave blank to generate from the name.">
            <Input id="mf-slug" name="slug" defaultValue={m?.slug ?? ""} placeholder="atlas-s21-pro" invalid={Boolean(fe.slug)} className="font-mono text-[13px]" />
          </Field>
          <Field label="Category" htmlFor="mf-category" required>
            <Select id="mf-category" name="category" defaultValue={m?.category ?? "SHA-256"}>
              {MACHINE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Algorithm" htmlFor="mf-algorithm" error={fe.algorithm} required>
            <Input id="mf-algorithm" name="algorithm" defaultValue={m?.algorithm ?? "SHA-256"} invalid={Boolean(fe.algorithm)} required />
          </Field>
          <Field label="Plate artwork" htmlFor="mf-art" hint="Illustrative hardware plate shown on catalog cards.">
            <Select id="mf-art" name="art" defaultValue={m?.art ?? "air"}>
              {ART_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </section>

      <section className="border-t border-line pt-5">
        <h3 className="mb-3 font-display text-[14.5px] font-bold text-ink">Primary payout asset</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Primary coin" htmlFor="mf-coin" required>
            <Select id="mf-coin" name="coin" defaultValue={m?.coin ?? "BTC"}>
              {Object.values(COINS)
                .filter((c) => c.symbol !== "USD")
                .map((c) => (
                  <option key={c.symbol} value={c.symbol}>
                    {c.symbol} · {c.name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Supported coins" htmlFor="mf-supported" hint="Comma-separated symbols, e.g. BTC, BCH, BSV.">
            <Input id="mf-supported" name="supportedCoins" defaultValue={(m?.supportedCoins ?? []).join(", ")} className="font-mono text-[13px]" />
          </Field>
        </div>
      </section>

      <section className="border-t border-line pt-5">
        <h3 className="mb-3 font-display text-[14.5px] font-bold text-ink">Hardware specifications</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Hashrate value" htmlFor="mf-hash" error={fe.hashrateValue} required>
            <Input id="mf-hash" name="hashrateValue" type="number" step="any" min="0" defaultValue={m?.hashrateValue ?? 200} invalid={Boolean(fe.hashrateValue)} required />
          </Field>
          <Field label="Hashrate unit" htmlFor="mf-hash-unit" required>
            <Input id="mf-hash-unit" name="hashrateUnit" defaultValue={m?.hashrateUnit ?? "TH/s"} required />
          </Field>
          <Field label="Power draw (W)" htmlFor="mf-power" error={fe.powerW} required>
            <Input id="mf-power" name="powerW" type="number" step="any" min="0" defaultValue={m?.powerW ?? 3500} invalid={Boolean(fe.powerW)} required />
          </Field>
          <Field label="Efficiency" htmlFor="mf-eff" required>
            <Input id="mf-eff" name="efficiency" type="number" step="any" min="0" defaultValue={m?.efficiency ?? 17.5} required />
          </Field>
          <Field label="Efficiency unit" htmlFor="mf-eff-unit" required>
            <Input id="mf-eff-unit" name="efficiencyUnit" defaultValue={m?.efficiencyUnit ?? "J/TH"} required />
          </Field>
          <Field label="Cooling" htmlFor="mf-cooling">
            <Input id="mf-cooling" name="cooling" defaultValue={m?.cooling ?? "Air-cooled"} />
          </Field>
        </div>
      </section>

      <section className="border-t border-line pt-5">
        <h3 className="mb-3 font-display text-[14.5px] font-bold text-ink">Rental capacity & pricing</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Total capacity" htmlFor="mf-total" error={fe.totalCapacity} required>
            <Input id="mf-total" name="totalCapacity" type="number" step="any" min="0" defaultValue={m?.totalCapacity ?? 100} invalid={Boolean(fe.totalCapacity)} required />
          </Field>
          <Field label="Available capacity" htmlFor="mf-avail" error={fe.availableCapacity} required>
            <Input id="mf-avail" name="availableCapacity" type="number" step="any" min="0" defaultValue={m?.availableCapacity ?? 100} invalid={Boolean(fe.availableCapacity)} required />
          </Field>
          <Field label="Capacity unit" htmlFor="mf-unit" required>
            <Input id="mf-unit" name="capacityUnit" defaultValue={m?.capacityUnit ?? "TH/s"} required />
          </Field>
          <Field label="Price per unit / day (USD)" htmlFor="mf-price" error={fe.pricePerUnitDay} required>
            <Input id="mf-price" name="pricePerUnitDay" type="number" step="any" min="0" defaultValue={m?.pricePerUnitDay ?? 0.12} invalid={Boolean(fe.pricePerUnitDay)} required />
          </Field>
          <Field label="Est. daily output per unit (coin)" htmlFor="mf-est" error={fe.estDailyPerUnitCoin} hint="Illustrative only — never a guarantee." required>
            <Input id="mf-est" name="estDailyPerUnitCoin" type="number" step="any" min="0" defaultValue={m?.estDailyPerUnitCoin ?? 0.00001} invalid={Boolean(fe.estDailyPerUnitCoin)} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Min days" htmlFor="mf-mind" error={fe.minDays} required>
              <Input id="mf-mind" name="minDays" type="number" step="1" min="1" defaultValue={m?.minDays ?? 7} invalid={Boolean(fe.minDays)} required />
            </Field>
            <Field label="Max days" htmlFor="mf-maxd" error={fe.maxDays} required>
              <Input id="mf-maxd" name="maxDays" type="number" step="1" min="1" defaultValue={m?.maxDays ?? 180} invalid={Boolean(fe.maxDays)} required />
            </Field>
          </div>
        </div>
      </section>

      <section className="border-t border-line pt-5">
        <h3 className="mb-3 font-display text-[14.5px] font-bold text-ink">Storefront & availability</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="mf-status" error={fe.status} required>
            <Select id="mf-status" name="status" defaultValue={m?.status ?? "active"} invalid={Boolean(fe.status)}>
              {MACHINE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tagline" htmlFor="mf-tagline" hint="One-line summary shown on cards and detail pages.">
            <Input id="mf-tagline" name="tagline" defaultValue={m?.tagline ?? ""} placeholder="High-efficiency SHA-256 workhorse" />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Description" htmlFor="mf-desc" error={fe.description} hint="Describe the hardware, hosting setup and who it suits. Minimum 20 characters." required>
            <Textarea id="mf-desc" name="description" rows={4} defaultValue={m?.description ?? ""} invalid={Boolean(fe.description)} required />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Feature bullets" htmlFor="mf-features" hint="One feature per line. Blank uses the default specification line.">
            <Textarea id="mf-features" name="features" rows={4} defaultValue={(m?.features ?? []).join("\n")} />
          </Field>
        </div>
        <div className="mt-4">
          <Checkbox name="featured" defaultChecked={m?.featured ?? false} label="Feature this machine on the marketplace and home page." />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-5">
        <SubmitButton variant="primary" pendingText="Saving machine…">
          <Save className="h-4 w-4" /> {m ? "Save changes" : "Add machine to fleet"}
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Customers                                                            */
/* ------------------------------------------------------------------ */

export function CustomerStatusForm({
  customerId,
  status,
  locked,
}: {
  customerId: string;
  status: UserStatus;
  locked?: boolean;
}) {
  const [state, formAction] = useActionState<AdminState, FormData>(setCustomerStatusAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="customerId" value={customerId} />
      <StateMessage state={state} />
      <Field label="Set account status" htmlFor="cs-status" hint="Every change requires a reason and is written to the audit trail.">
        <Select id="cs-status" name="status" defaultValue={status === "pending" ? "active" : status}>
          {USER_STATUSES.filter((s) => s !== "pending").map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Reason" htmlFor="cs-reason" error={fe.reason} required>
        <Textarea id="cs-reason" name="reason" rows={3} placeholder="Explain why this status change is being made…" invalid={Boolean(fe.reason)} required />
      </Field>
      <SubmitButton variant="primary" pendingText="Updating account…" disabled={locked}>
        <ShieldCheck className="h-4 w-4" /> Update status
      </SubmitButton>
      {locked && <p className="text-[11.5px] text-muted-strong">Your role cannot manage customer status.</p>}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Contracts                                                            */
/* ------------------------------------------------------------------ */

export function ContractStatusForm({ contractId, status }: { contractId: string; status: string }) {
  const [state, formAction] = useActionState<AdminState, FormData>(setContractStatusAction, null);
  const fe = state?.fieldErrors ?? {};
  const options = status === "active" ? ["active", "suspended", "cancelled"] : status === "suspended" ? ["suspended", "active", "cancelled"] : ["active", "suspended", "cancelled"];
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="contractId" value={contractId} />
      <StateMessage state={state} />
      <Field label="Contract status" htmlFor="ct-status" hint="Cancelling releases unearned reserved funds back to the customer.">
        <Select id="ct-status" name="status" defaultValue={status === "active" ? "active" : status === "suspended" ? "suspended" : "active"}>
          {options.map((s) => (
            <option key={s} value={s}>
              {s === "active" ? "Active (reactivate)" : statusLabel(s)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Reason" htmlFor="ct-reason" error={fe.reason} required>
        <Textarea id="ct-reason" name="reason" rows={3} placeholder="Add a short reason for the audit trail…" invalid={Boolean(fe.reason)} required />
      </Field>
      <SubmitButton variant="primary" pendingText="Updating contract…">
        <Save className="h-4 w-4" /> Apply contract change
      </SubmitButton>
      <p className="text-[11.5px] leading-relaxed text-muted-strong">
        Current status: <strong className="font-semibold text-ink">{statusLabel(status)}</strong>. Status changes notify the
        customer and are logged with your administrator identity.
      </p>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Deposits                                                             */
/* ------------------------------------------------------------------ */

export function DepositRejectForm({ depositId }: { depositId: string }) {
  const [state, formAction] = useActionState<AdminState, FormData>(rejectDepositAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={depositId} />
      <StateMessage state={state} />
      <Field label="Rejection reason" htmlFor={`dr-${depositId}`} error={fe.reason} required>
        <Textarea
          id={`dr-${depositId}`}
          name="reason"
          rows={2}
          placeholder="e.g. Transfer not found on-chain, wrong network or amount mismatch."
          invalid={Boolean(fe.reason)}
          className="!min-h-[72px]"
          required
        />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="dangerSoft" size="sm" pendingText="Rejecting…">
          <Ban className="h-3.5 w-3.5" /> Reject deposit
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Withdrawals                                                          */
/* ------------------------------------------------------------------ */

export function WithdrawalActions({ withdrawal }: { withdrawal: Withdrawal }) {
  const [state, formAction] = useActionState<AdminState, FormData>(updateWithdrawalAction, null);
  const fe = state?.fieldErrors ?? {};
  const w = withdrawal;
  const final = w.status === "completed" || w.status === "rejected";

  if (final) {
    return (
      <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12.5px] text-muted-strong">
        {w.status === "completed" ? (
          <>
            Paid out{w.payoutRef ? ` · reference ` : ""}
            {w.payoutRef && <span className="font-mono font-semibold text-ink">{w.payoutRef}</span>}. This request is
            final and recorded in the audit trail.
          </>
        ) : (
          <>Rejected{w.rejectionReason ? `: ${w.rejectionReason}` : ""}. The held amount was returned to the customer&apos;s available balance.</>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={w.id} />
      <StateMessage state={state} />

      {w.status === "processing" && (
        <Field label="Payout transaction reference" htmlFor={`wp-${w.id}`} error={fe.payoutRef} hint="Enter the on-chain hash or bank transfer reference after sending funds." required>
          <Input
            id={`wp-${w.id}`}
            name="payoutRef"
            placeholder="e.g. 0x9f2c… or bank transfer ref"
            invalid={Boolean(fe.payoutRef)}
            className="font-mono text-[13px]"
          />
        </Field>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`wr-${w.id}`} className="field-label">
            Note / rejection reason
          </label>
          <Textarea
            id={`wr-${w.id}`}
            name="reason"
            rows={2}
            placeholder="Optional verification note, required to reject."
            invalid={Boolean(fe.reason)}
            className="!min-h-[72px]"
          />
          {fe.reason && <p className="mt-1.5 text-[12.5px] font-medium text-[#b13232]">{fe.reason}</p>}
        </div>
        <div className="flex flex-col gap-2">
          {(w.status === "pending" || w.status === "verification_required") && (
            <SubmitButton name="action" value="process" variant="primary" size="sm" pendingText="Approving…">
              <Play className="h-3.5 w-3.5" /> Approve for payout
            </SubmitButton>
          )}
          {(w.status === "pending" || w.status === "processing") && (
            <SubmitButton name="action" value="request_verification" variant="outline" size="sm" pendingText="Updating…">
              <ShieldCheck className="h-3.5 w-3.5" /> Request verification
            </SubmitButton>
          )}
          {w.status === "processing" && (
            <SubmitButton name="action" value="record_payout" variant="gold" size="sm" pendingText="Recording…">
              <CircleDollarSign className="h-3.5 w-3.5" /> Record payout complete
            </SubmitButton>
          )}
          <SubmitButton name="action" value="reject" variant="dangerSoft" size="sm" pendingText="Rejecting…">
            <Ban className="h-3.5 w-3.5" /> Reject &amp; return funds
          </SubmitButton>
        </div>
      </div>
      <p className="text-[11.5px] leading-relaxed text-muted-strong">
        Approving moves the request to <strong className="font-semibold text-ink">Processing</strong>; after sending funds,
        record the payout reference to complete it. Rejecting returns the held amount to the customer&apos;s available
        balance.
      </p>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Finance adjustment                                                   */
/* ------------------------------------------------------------------ */

export function AdjustmentForm({ customers }: { customers: Array<{ id: string; name: string }> }) {
  const [state, formAction] = useActionState<AdminState, FormData>(postAdjustmentAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer" htmlFor="adj-customer" required>
          <Select id="adj-customer" name="customerId" required>
            <option value="">Select a customer…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Amount (USD)" htmlFor="adj-amount" error={fe.amount} hint="Positive credits, negative debits." required>
          <Input id="adj-amount" name="amount" type="number" step="0.01" placeholder="e.g. 25 or -10" invalid={Boolean(fe.amount)} required />
        </Field>
      </div>
      <Field label="Reason" htmlFor="adj-reason" error={fe.reason} required>
        <Textarea id="adj-reason" name="reason" rows={2} placeholder="Reference the ticket or reconciliation that justifies this adjustment." invalid={Boolean(fe.reason)} required />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Posting adjustment…">
          <CircleDollarSign className="h-4 w-4" /> Post adjustment
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Notifications                                                        */
/* ------------------------------------------------------------------ */

export function NotificationComposer({
  customers,
  isSuperAdmin,
}: {
  customers: Array<{ id: string; name: string }>;
  isSuperAdmin: boolean;
}) {
  const [state, formAction] = useActionState<AdminState, FormData>(sendNotificationAction, null);
  const fe = state?.fieldErrors ?? {};
  void customers;
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <Field label="Audience" htmlFor="nc-audience" error={fe.audience} required>
        <Select id="nc-audience" name="audience" defaultValue="my-customers">
          <option value="my-customers">Customers in my referral book</option>
          {isSuperAdmin && <option value="all-customers">All active customers on the platform</option>}
        </Select>
      </Field>
      <Field label="Title" htmlFor="nc-title" error={fe.title} required>
        <Input id="nc-title" name="title" placeholder="e.g. Scheduled maintenance window" invalid={Boolean(fe.title)} required />
      </Field>
      <Field label="Message" htmlFor="nc-body" error={fe.body} hint="Plain text shown in the customer's notifications inbox." required>
        <Textarea id="nc-body" name="body" rows={4} placeholder="Write a clear, useful update. Never promise returns or guaranteed output." invalid={Boolean(fe.body)} required />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Sending…">
          <BellRing className="h-4 w-4" /> Send notification
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Support                                                              */
/* ------------------------------------------------------------------ */

export function AdminTicketReplyForm({ ticket }: { ticket: SupportTicket }) {
  const [state, formAction] = useActionState<AdminState, FormData>(replyTicketAdminAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticket.id} />
      <StateMessage state={state} />
      <Field label="Reply to customer" htmlFor={`atr-${ticket.id}`} error={fe.message} required>
        <Textarea
          id={`atr-${ticket.id}`}
          name="message"
          rows={4}
          placeholder="Write a clear reply. Never request passwords or 2FA codes."
          invalid={Boolean(fe.message)}
          required
        />
      </Field>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field label="Set status" htmlFor={`ats-${ticket.id}`} className="w-[190px]">
          <Select id={`ats-${ticket.id}`} name="status" defaultValue={ticket.status}>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </Select>
        </Field>
        <SubmitButton variant="primary" pendingText="Sending reply…">
          <Send className="h-4 w-4" /> Send reply
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Admin users                                                          */
/* ------------------------------------------------------------------ */

export function CreateAdminForm() {
  const [state, formAction] = useActionState<AdminState, FormData>(createAdminAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <StateMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="ca-name" error={fe.fullName} required>
          <Input id="ca-name" name="fullName" placeholder="e.g. Kemi Alade" invalid={Boolean(fe.fullName)} required />
        </Field>
        <Field label="Work email" htmlFor="ca-email" error={fe.email} required>
          <Input id="ca-email" name="email" type="email" placeholder="name@minecore.io" invalid={Boolean(fe.email)} required />
        </Field>
        <Field label="Phone" htmlFor="ca-phone">
          <Input id="ca-phone" name="phone" type="tel" placeholder="+234 …" />
        </Field>
        <Field label="Role" htmlFor="ca-role" error={fe.role} required>
          <Select id="ca-role" name="role" defaultValue="support" invalid={Boolean(fe.role)}>
            {ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel(r)}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Referral code (optional)"
          htmlFor="ca-code"
          error={fe.referralCode}
          hint="6–20 chars: A–Z, 0–9, dashes. Auto-generated when blank."
          className="sm:col-span-2"
        >
          <Input id="ca-code" name="referralCode" placeholder="e.g. MC-GOLD-9001" invalid={Boolean(fe.referralCode)} className="font-mono uppercase" />
        </Field>
      </div>
      <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
        New administrators start with the default permissions for their role and a unique referral code. Demo mode sets
        their password to the standard demo credential shown on the sign-in page. Every appointment is written to the
        audit trail.
      </div>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Appointing administrator…">
          <UserPlus className="h-4 w-4" /> Appoint administrator
        </SubmitButton>
      </div>
    </form>
  );
}

export function EditAdminForm({ admin, self }: { admin: Profile; self: boolean }) {
  const [state, formAction] = useActionState<AdminState, FormData>(updateAdminAction, null);
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="adminId" value={admin.id} />
      <StateMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Role" htmlFor={`ea-role-${admin.id}`}>
          <Select id={`ea-role-${admin.id}`} name="role" defaultValue={admin.role} disabled={self}>
            {ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel(r)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status" htmlFor={`ea-status-${admin.id}`}>
          <Select id={`ea-status-${admin.id}`} name="status" defaultValue={admin.status === "active" ? "active" : "suspended"} disabled={self}>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
        </Field>
      </div>
      {self ? (
        <p className="text-[11.5px] text-muted-strong">You cannot change your own role or status.</p>
      ) : (
        <SubmitButton variant="outline" size="sm" pendingText="Saving…">
          <Save className="h-3.5 w-3.5" /> Save administrator
        </SubmitButton>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Roles & permissions                                                  */
/* ------------------------------------------------------------------ */

export function RoleMatrixForm({ role }: { role: RoleDef }) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveRolePermissionsAction, null);
  const locked = role.id === "super_admin";
  const groups = Array.from(new Set(PERMISSIONS.map((p) => p.group)));

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="roleId" value={role.id} />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-ink">{role.name}</h3>
          <span className="rounded-full bg-[#eef3f8] px-2.5 py-1 text-[11px] font-semibold text-royal">{role.id}</span>
          {locked && <span className="rounded-full bg-[#f7efe0] px-2.5 py-1 text-[11px] font-semibold text-[#7d5c28]">Always full access</span>}
        </div>
        <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-muted-strong">{ROLE_DESCRIPTIONS[role.id as AdminRole]}</p>
      </div>

      <StateMessage state={state} />

      <div className="space-y-4">
        {groups.map((group) => (
          <fieldset key={group} disabled={locked} className="rounded-2xl border border-line bg-[#fafbfd] px-4 py-3.5">
            <legend className="px-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">{group}</legend>
            <div className="mt-1 grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
              {PERMISSIONS.filter((p) => p.group === group).map((p) => (
                <label
                  key={p.key}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-1.5 py-1 text-[12.5px] leading-snug ${
                    locked ? "cursor-not-allowed opacity-70" : "hover:bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="perm"
                    value={p.key}
                    defaultChecked={role.permissions.includes(p.key)}
                    disabled={locked}
                    className="mt-0.5 h-[17px] w-[17px] shrink-0 cursor-pointer rounded-[5px] border-[#c3cedb] accent-[#174b78] disabled:cursor-not-allowed"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{p.label}</span>
                    <span className="block text-[11.5px] text-muted-strong">
                      <span className="font-mono">{p.key}</span> · {p.description}
                    </span>
                    {p.risk && (
                      <span
                        className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          p.risk === "critical"
                            ? "bg-[#fdf0f0] text-[#9c2b2b]"
                            : p.risk === "sensitive"
                              ? "bg-[#fbf3e4] text-[#8a5d12]"
                              : "bg-[#eef3f8] text-royal"
                        }`}
                      >
                        {p.risk}
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[11.5px] leading-relaxed text-muted-strong">
          {locked
            ? "The super administrator always retains every permission and cannot be locked out of the console."
            : "Changes apply immediately to every administrator holding this role. Each save is written to the audit trail."}
        </p>
        <SubmitButton variant="primary" pendingText="Saving permissions…" disabled={locked}>
          <Save className="h-4 w-4" /> Save permissions
        </SubmitButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Settings                                                             */
/* ------------------------------------------------------------------ */

function Toggle({
  name,
  label,
  defaultChecked,
  hint,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3">
      <span>
        <span className="block text-[13px] font-semibold text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted-strong">{hint}</span>}
      </span>
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md border-[#c3cedb] accent-[#174b78]"
      />
    </label>
  );
}

export function PlatformSettingsForm({ settings }: { settings: PlatformSettings }) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveSettingsAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="section" value="platform" />
      <StateMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Platform name" htmlFor="ps-name" error={fe.platformName} required>
          <Input id="ps-name" name="platformName" defaultValue={settings.platformName} invalid={Boolean(fe.platformName)} required />
        </Field>
        <Field label="Support email" htmlFor="ps-email" error={fe.supportEmail} required>
          <Input id="ps-email" name="supportEmail" type="email" defaultValue={settings.supportEmail} invalid={Boolean(fe.supportEmail)} required />
        </Field>
      </div>
      <Toggle name="maintenanceMode" label="Maintenance mode" defaultChecked={settings.maintenanceMode} hint="Show the maintenance notice on transactional surfaces while updates are applied." />
      <Field label="Maintenance message" htmlFor="ps-msg">
        <Textarea id="ps-msg" name="maintenanceMessage" rows={2} defaultValue={settings.maintenanceMessage} />
      </Field>
      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Saving…">
          <Save className="h-4 w-4" /> Save platform settings
        </SubmitButton>
      </div>
    </form>
  );
}

export function PaymentSettingsForm({ settings }: { settings: PlatformSettings }) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveSettingsAction, null);
  const s = settings;
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="section" value="payments" />
      <StateMessage state={state} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle name="cryptoEnabled" label="Crypto deposits" defaultChecked={s.deposit.cryptoEnabled} hint="Allow customers to submit crypto deposit requests." />
        <Toggle name="bankEnabled" label="Bank deposits" defaultChecked={s.deposit.bankEnabled} hint="Allow bank transfer deposit requests with a reference." />
      </div>

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Deposit limits</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum crypto deposit (USD)" htmlFor="pay-mincrypto">
            <Input id="pay-mincrypto" name="minCryptoUsd" type="number" step="any" min="0" defaultValue={s.deposit.minCryptoUsd} />
          </Field>
          <Field label="Minimum bank deposit (USD)" htmlFor="pay-minbank">
            <Input id="pay-minbank" name="minBankUsd" type="number" step="any" min="0" defaultValue={s.deposit.minBankUsd} />
          </Field>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Withdrawal controls</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Minimum withdrawal (USD)" htmlFor="pay-minwd">
            <Input id="pay-minwd" name="minUsd" type="number" step="any" min="0" defaultValue={s.withdraw.minUsd} />
          </Field>
          <Field label="Daily withdrawal cap (USD)" htmlFor="pay-maxwd">
            <Input id="pay-maxwd" name="maxUsdDaily" type="number" step="any" min="0" defaultValue={s.withdraw.maxUsdDaily} />
          </Field>
          <Field label="Crypto network fee (%)" htmlFor="pay-cryptofee">
            <Input id="pay-cryptofee" name="cryptoFeePct" type="number" step="any" min="0" defaultValue={s.withdraw.cryptoFeePct} />
          </Field>
          <Field label="Bank transfer fee (USD flat)" htmlFor="pay-bankfee">
            <Input id="pay-bankfee" name="bankFeeFlat" type="number" step="any" min="0" defaultValue={s.withdraw.bankFeeFlat} />
          </Field>
          <Field label="Processing window (hours)" htmlFor="pay-hours">
            <Input id="pay-hours" name="processingHours" type="number" step="1" min="1" defaultValue={s.withdraw.processingHours} />
          </Field>
        </div>
        <div className="mt-4">
          <Toggle name="require2fa" label="Require 2FA code for withdrawals" defaultChecked={s.withdraw.require2fa} hint="Customers must enter a 6-digit code with every withdrawal request." />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Bank transfer details</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bank name" htmlFor="pay-bankname">
            <Input id="pay-bankname" name="bankName" defaultValue={s.bank.bankName} />
          </Field>
          <Field label="Account name" htmlFor="pay-accname">
            <Input id="pay-accname" name="accountName" defaultValue={s.bank.accountName} />
          </Field>
          <Field label="Account number" htmlFor="pay-accnum">
            <Input id="pay-accnum" name="accountNumber" defaultValue={s.bank.accountNumber} className="font-mono" />
          </Field>
          <Field label="Reference prefix" htmlFor="pay-refprefix" hint="Used to generate unique bank deposit references.">
            <Input id="pay-refprefix" name="referencePrefix" defaultValue={s.bank.referencePrefix} className="font-mono uppercase" />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Transfer instructions" htmlFor="pay-instr">
            <Textarea id="pay-instr" name="instructions" rows={2} defaultValue={s.bank.instructions} readOnly className="bg-[#f4f7fa]" />
          </Field>
        </div>
      </div>

      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Saving…">
          <Save className="h-4 w-4" /> Save payment settings
        </SubmitButton>
      </div>
    </form>
  );
}

export function RentalSettingsForm({ settings }: { settings: PlatformSettings }) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveSettingsAction, null);
  const fe = state?.fieldErrors ?? {};
  const s = settings;
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="section" value="rental" />
      <StateMessage state={state} />

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Rental terms</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Service fee (%)" htmlFor="rs-fee">
            <Input id="rs-fee" name="serviceFeePct" type="number" step="any" min="0" defaultValue={s.rental.serviceFeePct} />
          </Field>
          <Field label="Minimum duration (days)" htmlFor="rs-mind">
            <Input id="rs-mind" name="minDurationDays" type="number" step="1" min="1" defaultValue={s.rental.minDurationDays} />
          </Field>
          <Field label="Maximum duration (days)" htmlFor="rs-maxd" error={fe.maxDurationDays}>
            <Input id="rs-maxd" name="maxDurationDays" type="number" step="1" min="1" defaultValue={s.rental.maxDurationDays} invalid={Boolean(fe.maxDurationDays)} />
          </Field>
          <Field label="Early termination fee (%)" htmlFor="rs-etf">
            <Input id="rs-etf" name="earlyTerminationFeePct" type="number" step="any" min="0" defaultValue={s.rental.earlyTerminationFeePct} />
          </Field>
        </div>
        <div className="mt-4">
          <Toggle name="autoRenew" label="Offer auto-renewal at contract end" defaultChecked={s.rental.autoRenew} hint="Customers can opt in to renew capacity when a contract completes, subject to availability." />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Mining operations</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Payout frequency" htmlFor="rs-freq" hint="Shown on contracts and checkout.">
            <Select id="rs-freq" name="payoutFrequency" defaultValue={s.mining.payoutFrequency}>
              {["Daily", "Every 3 days", "Weekly", "Bi-weekly"].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Discrepancy alert threshold (%)" htmlFor="rs-disc">
            <Input id="rs-disc" name="discrepancyThresholdPct" type="number" step="any" min="0" defaultValue={s.mining.discrepancyThresholdPct} />
          </Field>
          <Field label="Pool endpoint" htmlFor="rs-pool">
            <Input id="rs-pool" name="poolUrl" defaultValue={s.mining.poolUrl} className="font-mono text-[13px]" />
          </Field>
          <Field label="Worker name prefix" htmlFor="rs-worker">
            <Input id="rs-worker" name="workerPrefix" defaultValue={s.mining.workerPrefix} className="font-mono text-[13px]" />
          </Field>
          <Field label="Maintenance window" htmlFor="rs-maint">
            <Input id="rs-maint" name="maintenanceWindow" defaultValue={s.mining.maintenanceWindow} />
          </Field>
        </div>
      </div>

      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Saving…">
          <Save className="h-4 w-4" /> Save rental &amp; mining settings
        </SubmitButton>
      </div>
    </form>
  );
}

export function SecuritySettingsForm({ settings }: { settings: PlatformSettings }) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveSettingsAction, null);
  const s = settings;
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="section" value="security" />
      <StateMessage state={state} />

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Session & login security</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Session timeout (minutes)" htmlFor="ss-timeout">
            <Input id="ss-timeout" name="sessionTimeoutMinutes" type="number" step="1" min="5" defaultValue={s.security.sessionTimeoutMinutes} />
          </Field>
          <Field label="Max login attempts" htmlFor="ss-attempts">
            <Input id="ss-attempts" name="maxLoginAttempts" type="number" step="1" min="1" defaultValue={s.security.maxLoginAttempts} />
          </Field>
          <Field label="Lockout duration (minutes)" htmlFor="ss-lockout">
            <Input id="ss-lockout" name="lockoutMinutes" type="number" step="1" min="1" defaultValue={s.security.lockoutMinutes} />
          </Field>
          <Field label="Minimum password length" htmlFor="ss-pwlen">
            <Input id="ss-pwlen" name="passwordMinLength" type="number" step="1" min="8" defaultValue={s.security.passwordMinLength} />
          </Field>
        </div>
        <div className="mt-4">
          <Toggle name="requireAdmin2fa" label="Require 2FA for administrator sign-in" defaultChecked={s.security.requireAdmin2fa} hint="Administrators must confirm a 6-digit code for sensitive console sessions." />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted-strong">Email notifications</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle name="emailOnDeposit" label="Email on deposit confirmation" defaultChecked={s.notifications.emailOnDeposit} />
          <Toggle name="emailOnWithdrawal" label="Email on withdrawal updates" defaultChecked={s.notifications.emailOnWithdrawal} />
          <Toggle name="emailOnMiningPayout" label="Email on mining payout summaries" defaultChecked={s.notifications.emailOnMiningPayout} />
          <Toggle name="emailOnContractEnd" label="Email on contract end" defaultChecked={s.notifications.emailOnContractEnd} />
        </div>
      </div>

      <div className="flex justify-end">
        <SubmitButton variant="primary" pendingText="Saving…">
          <KeyRound className="h-4 w-4" /> Save security settings
        </SubmitButton>
      </div>
    </form>
  );
}

export function NetworkConfigForm({ network }: { network: NetworkConfig }) {
  const [state, formAction] = useActionState<AdminState, FormData>(updateNetworkAction, null);
  const n = network;
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={n.id} />
      <StateMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Coin" htmlFor={`net-coin-${n.id}`}>
          <Input id={`net-coin-${n.id}`} defaultValue={`${n.coin} · ${n.name}`} disabled readOnly className="bg-[#f1f4f8]" />
        </Field>
        <Field label="Min confirmations" htmlFor={`net-conf-${n.id}`}>
          <Input id={`net-conf-${n.id}`} name="minConfirmations" type="number" step="1" min="0" defaultValue={n.minConfirmations} />
        </Field>
        <Field label="Min deposit" htmlFor={`net-min-${n.id}`}>
          <Input id={`net-min-${n.id}`} name="minDeposit" type="number" step="any" min="0" defaultValue={n.minDeposit} />
        </Field>
        <Field label="Withdrawal fee" htmlFor={`net-fee-${n.id}`}>
          <Input id={`net-fee-${n.id}`} name="withdrawalFee" type="number" step="any" min="0" defaultValue={n.withdrawalFee} />
        </Field>
        <Field label="Deposit address" htmlFor={`net-addr-${n.id}`}>
          <Input id={`net-addr-${n.id}`} name="depositAddress" defaultValue={n.depositAddress} className="font-mono text-[12px]" spellCheck={false} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-[12.5px] font-semibold text-ink">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={n.enabled}
            className="h-[18px] w-[18px] cursor-pointer rounded-[5px] border-[#c3cedb] accent-[#174b78]"
          />
          Network enabled for deposits & withdrawals
        </label>
        <SubmitButton variant="outline" size="sm" pendingText="Updating network…">
          <RefreshCw className="h-3.5 w-3.5" /> Save {n.coin} network
        </SubmitButton>
      </div>
    </form>
  );
}
