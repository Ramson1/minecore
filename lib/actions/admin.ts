"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ADMIN_ROLES, ALL_PERMISSION_KEYS, DEMO_PASSWORD } from "../constants";
import { adminCanSeeCustomer, can, getSessionUser, isDemoMode } from "../auth";
import { getDb, setCredential } from "../demo/store";
import { logAdminAction, pushNotification } from "../demo/log";
import { getProfile } from "../repo";
import type {
  AdminRole,
  ContractStatus,
  Machine,
  MachineArt,
  MachineCategory,
  MachineStatus,
  NotificationType,
  PlatformSettings,
  Profile,
  TicketStatus,
  Transaction,
  WithdrawalStatus,
} from "../types";

export type AdminState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  code?: string;
} | null;

async function guard(permission: string): Promise<{ admin: Profile } | { error: AdminState }> {
  const user = await getSessionUser();
  if (!user || user.role === "customer") return { error: { ok: false, message: "Administrator access required." } };
  if (!can(user, permission)) return { error: { ok: false, message: "Your role does not include this permission." } };
  return { admin: user };
}

function refreshAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard", "layout");
}

function note(admin: Profile, userId: string, title: string, body: string, type: NotificationType, href: string) {
  pushNotification({ userId, audience: "customer", title, body, type, href });
  void admin;
}

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export async function setCustomerStatusAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("customers.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const customerId = String(formData.get("customerId") ?? "");
  const status = String(formData.get("status") ?? "") as Profile["status"];
  const reason = String(formData.get("reason") ?? "").trim();
  if (!["active", "suspended", "restricted"].includes(status)) return { ok: false, message: "Choose a valid account status." };
  if (!reason) return { ok: false, fieldErrors: { reason: "Add a short reason for the audit trail." } };
  if (!adminCanSeeCustomer(admin, customerId)) return { ok: false, message: "Customer is outside your referral book." };
  const customer = getProfile(customerId);
  if (!customer || customer.role !== "customer") return { ok: false, message: "Customer not found." };
  if (customer.status === status) return { ok: false, message: `Account is already ${status}.` };

  if (isDemoMode()) {
    const before = customer.status;
    customer.status = status;
    logAdminAction(admin, {
      action: status === "suspended" ? "customer.suspended" : status === "restricted" ? "customer.restricted" : "customer.reactivated",
      targetType: "customer",
      targetId: customer.id,
      targetLabel: customer.fullName,
      summary: `${status === "suspended" ? "Suspended" : status === "restricted" ? "Restricted" : "Reactivated"} ${customer.fullName}'s account. Reason: ${reason}`,
      before,
      after: status,
    });
    note(
      admin,
      customer.id,
      status === "active" ? "Account reactivated" : status === "suspended" ? "Account suspended" : "Account restricted",
      status === "active"
        ? "Your account is active again. You can resume deposits, rentals and withdrawals subject to verification."
        : status === "suspended"
          ? "Your account has been suspended. Contact support for a review."
          : "Your account has been restricted. Some actions such as withdrawals are unavailable while under review.",
      "security",
      "/dashboard",
    );
    refreshAll();
    return { ok: true, message: `${customer.fullName} is now ${status}.` };
  }
  return { ok: false, message: "Supabase mode: use the admin RPC set_customer_status." };
}

/* ------------------------------------------------------------------ */
/* Machines                                                            */
/* ------------------------------------------------------------------ */

export async function saveMachineAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("machines.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const series = String(formData.get("series") ?? "").trim() || "MineCore Series";
  const slugInput = String(formData.get("slug") ?? "").trim().toLowerCase();
  const category = String(formData.get("category") ?? "SHA-256") as MachineCategory;
  const algorithm = String(formData.get("algorithm") ?? "").trim();
  const coin = String(formData.get("coin") ?? "BTC") as Machine["coin"];
  const hashrateValue = Number(formData.get("hashrateValue") ?? 0);
  const hashrateUnit = String(formData.get("hashrateUnit") ?? "TH/s").trim();
  const powerW = Number(formData.get("powerW") ?? 0);
  const efficiency = Number(formData.get("efficiency") ?? 0);
  const efficiencyUnit = String(formData.get("efficiencyUnit") ?? "J/TH").trim();
  const cooling = String(formData.get("cooling") ?? "").trim() || "Air-cooled";
  const totalCapacity = Number(formData.get("totalCapacity") ?? 0);
  const availableCapacity = Number(formData.get("availableCapacity") ?? 0);
  const capacityUnit = String(formData.get("capacityUnit") ?? "TH/s").trim();
  const pricePerUnitDay = Number(formData.get("pricePerUnitDay") ?? 0);
  const estDailyPerUnitCoin = Number(formData.get("estDailyPerUnitCoin") ?? 0);
  const minDays = Math.round(Number(formData.get("minDays") ?? 7));
  const maxDays = Math.round(Number(formData.get("maxDays") ?? 180));
  const status = String(formData.get("status") ?? "active") as MachineStatus;
  const featured = formData.get("featured") === "on";
  const tagline = String(formData.get("tagline") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const features = String(formData.get("features") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const art = String(formData.get("art") ?? "air") as MachineArt;
  const supportedCoins = String(formData.get("supportedCoins") ?? coin)
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean) as Machine["supportedCoins"];

  const errors: Record<string, string> = {};
  if (name.length < 3) errors.name = "Enter the machine name.";
  if (!algorithm) errors.algorithm = "Enter the mining algorithm.";
  if (!(hashrateValue > 0)) errors.hashrateValue = "Hashrate must be greater than zero.";
  if (!(powerW > 0)) errors.powerW = "Power consumption must be greater than zero.";
  if (!(totalCapacity > 0)) errors.totalCapacity = "Total capacity must be greater than zero.";
  if (availableCapacity < 0 || availableCapacity > totalCapacity) errors.availableCapacity = "Available capacity must be between 0 and total capacity.";
  if (!(pricePerUnitDay > 0)) errors.pricePerUnitDay = "Rental price must be greater than zero.";
  if (!(estDailyPerUnitCoin > 0)) errors.estDailyPerUnitCoin = "Estimated daily output must be greater than zero.";
  if (minDays < 1) errors.minDays = "Minimum duration is at least 1 day.";
  if (maxDays < minDays) errors.maxDays = "Maximum duration must be at least the minimum.";
  if (!["active", "inactive", "maintenance"].includes(status)) errors.status = "Choose a valid status.";
  if (description.length < 20) errors.description = "Add a short description (20+ characters).";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  if (isDemoMode()) {
    const db = getDb();
    const computedSlug =
      slugInput ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const duplicate = db.machines.find((m) => m.slug === computedSlug && m.id !== id);
    if (duplicate) return { ok: false, fieldErrors: { slug: "That slug is already used by another machine." } };

    const data = {
      name,
      series,
      slug: computedSlug,
      category,
      algorithm,
      coin,
      supportedCoins: supportedCoins.length ? supportedCoins : [coin],
      hashrateValue,
      hashrateUnit,
      powerW,
      efficiency,
      efficiencyUnit,
      cooling,
      totalCapacity,
      availableCapacity,
      capacityUnit,
      pricePerUnitDay,
      estDailyPerUnitCoin,
      minDays,
      maxDays,
      status,
      featured,
      tagline: tagline || name,
      description,
      features: features.length ? features : [machineFeature(hashrateValue, hashrateUnit, efficiency, efficiencyUnit)],
      art,
    };

    if (id) {
      const machine = db.machines.find((m) => m.id === id);
      if (!machine) return { ok: false, message: "Machine not found." };
      const before = `${machine.name} · ${machine.status} · ${machine.availableCapacity}/${machine.totalCapacity} ${machine.capacityUnit} · $${machine.pricePerUnitDay}/${machine.capacityUnit}/day`;
      Object.assign(machine, data);
      const after = `${machine.name} · ${machine.status} · ${machine.availableCapacity}/${machine.totalCapacity} ${machine.capacityUnit} · $${machine.pricePerUnitDay}/${machine.capacityUnit}/day`;
      logAdminAction(admin, {
        action: "machine.updated",
        targetType: "machine",
        targetId: machine.id,
        targetLabel: machine.name,
        summary: `Updated ${machine.name} configuration.`,
        before,
        after,
      });
      refreshAll();
      redirect("/admin/machines?saved=updated");
    }

    const machine: Machine = {
      id: `mac_${Date.now().toString(36)}`,
      ...data,
      createdAt: new Date().toISOString(),
    };
    db.machines.push(machine);
    logAdminAction(admin, {
      action: "machine.created",
      targetType: "machine",
      targetId: machine.id,
      targetLabel: machine.name,
      summary: `Added ${machine.name} to the mining fleet (${machine.totalCapacity} ${machine.capacityUnit} capacity).`,
      after: `${machine.status} · $${machine.pricePerUnitDay}/${machine.capacityUnit}/day`,
    });
    refreshAll();
    redirect("/admin/machines?saved=created");
  }
  return { ok: false, message: "Supabase mode: machines are written through admin_machines RPC." };
}

function machineFeature(h: number, hu: string, e: number, eu: string) {
  return `${h} ${hu} nameplate hashrate · ${e} ${eu} efficiency`;
}

export async function toggleMachineStatusAction(formData: FormData) {
  const g = await guard("machines.manage");
  if ("error" in g) return;
  const admin = g.admin;
  if (!isDemoMode()) return;
  const db = getDb();
  const machine = db.machines.find((m) => m.id === String(formData.get("id")));
  if (!machine) return;
  const before = machine.status;
  const next: MachineStatus = before === "inactive" ? "active" : "inactive";
  machine.status = next;
  logAdminAction(admin, {
    action: "machine.status_changed",
    targetType: "machine",
    targetId: machine.id,
    targetLabel: machine.name,
    summary: `Changed ${machine.name} status from ${before} to ${next}.`,
    before,
    after: next,
  });
  refreshAll();
}

export async function deleteMachineAction(formData: FormData) {
  const g = await guard("machines.manage");
  if ("error" in g) return;
  const admin = g.admin;
  if (!isDemoMode()) return;
  const db = getDb();
  const machine = db.machines.find((m) => m.id === String(formData.get("id")));
  if (!machine) return;
  const linked = db.contracts.some((c) => c.machineId === machine.id && (c.status === "active" || c.status === "pending"));
  if (linked) {
    redirect(`/admin/machines?error=in-use&id=${machine.id}`);
  }
  db.machines = db.machines.filter((m) => m.id !== machine.id);
  logAdminAction(admin, {
    action: "machine.deleted",
    targetType: "machine",
    targetId: machine.id,
    targetLabel: machine.name,
    summary: `Removed ${machine.name} from the catalog.`,
    before: `${machine.name} · ${machine.status}`,
    after: "deleted",
  });
  refreshAll();
  redirect("/admin/machines?saved=deleted");
}

/* ------------------------------------------------------------------ */
/* Contracts                                                           */
/* ------------------------------------------------------------------ */

export async function setContractStatusAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("contracts.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const contractId = String(formData.get("contractId") ?? "");
  const status = String(formData.get("status") ?? "") as ContractStatus;
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { ok: false, fieldErrors: { reason: "Add a short reason for the audit trail." } };
  if (!["active", "suspended", "cancelled"].includes(status)) return { ok: false, message: "Unsupported contract status." };

  if (isDemoMode()) {
    const db = getDb();
    const contract = db.contracts.find((c) => c.id === contractId);
    if (!contract) return { ok: false, message: "Contract not found." };
    const customer = getProfile(contract.userId);
    if (!customer || !adminCanSeeCustomer(admin, customer.id)) {
      return { ok: false, message: "Contract is outside your referral book." };
    }
    if (contract.status === status) return { ok: false, message: `Contract is already ${status}.` };
    const before = contract.status;

    if (status === "cancelled" && (before === "active" || before === "pending")) {
      const machine = db.machines.find((m) => m.id === contract.machineId);
      if (machine && before === "active") {
        machine.availableCapacity = Math.min(machine.totalCapacity, Number((machine.availableCapacity + contract.capacity).toFixed(4)));
      }
      // Release unearned reserved funds back to the customer's available cash
      const wallet = db.wallets.find((w) => w.userId === contract.userId);
      const usd = wallet?.assets.find((a) => a.coin === "USD");
      const release = before === "active" ? contract.lockedRemaining : before === "pending" ? contract.totalCost : 0;
      if (usd && release > 0) {
        usd.locked = Math.max(0, Number((usd.locked - release).toFixed(2)));
        usd.available = Number((usd.available + release).toFixed(2));
        const tx: Transaction = {
          id: `txn_ref_${Date.now().toString(36)}`,
          ref: `TX-RF${String(db.transactions.length + 1).padStart(5, "0")}`,
          userId: contract.userId,
          type: "refund",
          coin: "USD",
          amount: release,
          usdValue: release,
          status: "completed",
          createdAt: new Date().toISOString(),
          description: `Unearned rental balance released after contract ${contract.code} cancellation`,
          relatedRef: contract.code,
        };
        db.transactions.unshift(tx);
      }
      contract.lockedRemaining = 0;
    }
    contract.status = status;
    logAdminAction(admin, {
      action: `contract.${status === "cancelled" ? "cancelled" : status === "suspended" ? "suspended" : "reactivated"}`,
      targetType: "contract",
      targetId: contract.id,
      targetLabel: `${contract.code} · ${contract.machineName}`,
      summary: `${status === "cancelled" ? "Cancelled" : status === "suspended" ? "Suspended" : "Reactivated"} contract ${contract.code}. Reason: ${reason}`,
      before,
      after: status,
    });
    note(
      admin,
      contract.userId,
      status === "cancelled" ? "Contract cancelled" : status === "suspended" ? "Contract suspended" : "Contract reactivated",
      status === "cancelled"
        ? `Contract ${contract.code} was cancelled. Any unearned reserved balance has been returned to your available cash balance.`
        : status === "suspended"
          ? `Contract ${contract.code} is temporarily suspended while our operations team reviews it.`
          : `Contract ${contract.code} is active again.`,
      "contract",
      `/dashboard/contracts/${contract.id}`,
    );
    refreshAll();
    return { ok: true, message: `${contract.code} is now ${status}.` };
  }
  return { ok: false, message: "Supabase mode: contract status changes use admin_contracts RPC." };
}

/* ------------------------------------------------------------------ */
/* Deposits                                                            */
/* ------------------------------------------------------------------ */

export async function confirmDepositAction(formData: FormData) {
  const g = await guard("deposits.manage");
  if ("error" in g) return;
  const admin = g.admin;
  if (!isDemoMode()) return;
  const db = getDb();
  const deposit = db.deposits.find((d) => d.id === String(formData.get("id")));
  if (!deposit || !["pending", "processing"].includes(deposit.status)) return;
  const customer = getProfile(deposit.userId);
  if (!customer || !adminCanSeeCustomer(admin, customer.id)) return;

  const before = deposit.status;
  deposit.status = "confirmed";
  deposit.confirmations = deposit.requiredConfirmations;
  deposit.reviewedAt = new Date().toISOString();
  deposit.reviewedBy = admin.id;

  const wallet = db.wallets.find((w) => w.userId === deposit.userId);
  const asset = wallet?.assets.find((a) => a.coin === deposit.asset);
  if (asset) asset.available = Number((asset.available + deposit.amount).toFixed(8));

  const tx: Transaction = {
    id: `txn_dep_${Date.now().toString(36)}`,
    ref: `TX-D${String(db.transactions.length + 1).padStart(5, "0")}`,
    userId: deposit.userId,
    type: "deposit",
    coin: deposit.asset,
    amount: deposit.amount,
    usdValue: deposit.usdValue,
    status: "completed",
    createdAt: new Date().toISOString(),
    description: deposit.method === "crypto" ? `${deposit.network ?? deposit.asset} deposit confirmed` : "Bank transfer deposit confirmed",
    relatedRef: deposit.ref,
  };
  db.transactions.unshift(tx);

  logAdminAction(admin, {
    action: "deposit.confirmed",
    targetType: "deposit",
    targetId: deposit.id,
    targetLabel: `${deposit.ref} · ${deposit.amount} ${deposit.asset}`,
    summary: `Verified and confirmed ${deposit.method} deposit ${deposit.ref} for ${customer.fullName} ($${deposit.usdValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}).`,
    before,
    after: "confirmed",
  });
  note(admin, customer.id, "Deposit confirmed", `${deposit.amount} ${deposit.asset} has been credited to your wallet. Reference ${deposit.ref}.`, "deposit", "/dashboard/wallet");
  refreshAll();
}

export async function markDepositProcessingAction(formData: FormData) {
  const g = await guard("deposits.manage");
  if ("error" in g) return;
  const admin = g.admin;
  if (!isDemoMode()) return;
  const db = getDb();
  const deposit = db.deposits.find((d) => d.id === String(formData.get("id")));
  if (!deposit || deposit.status !== "pending") return;
  if (!adminCanSeeCustomer(admin, deposit.userId)) return;
  deposit.status = "processing";
  logAdminAction(admin, {
    action: "deposit.processing",
    targetType: "deposit",
    targetId: deposit.id,
    targetLabel: `${deposit.ref} · ${deposit.amount} ${deposit.asset}`,
    summary: `Marked deposit ${deposit.ref} as processing while confirmations are checked.`,
    before: "pending",
    after: "processing",
  });
  refreshAll();
}

export async function rejectDepositAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("deposits.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { ok: false, fieldErrors: { reason: "Add a reason so the customer understands the rejection." } };
  if (isDemoMode()) {
    const db = getDb();
    const deposit = db.deposits.find((d) => d.id === id);
    if (!deposit) return { ok: false, message: "Deposit not found." };
    if (!["pending", "processing"].includes(deposit.status)) return { ok: false, message: "This deposit can no longer be rejected." };
    if (!adminCanSeeCustomer(admin, deposit.userId)) return { ok: false, message: "Deposit is outside your referral book." };
    const before = deposit.status;
    deposit.status = "rejected";
    deposit.reviewedAt = new Date().toISOString();
    deposit.reviewedBy = admin.id;
    logAdminAction(admin, {
      action: "deposit.rejected",
      targetType: "deposit",
      targetId: deposit.id,
      targetLabel: `${deposit.ref} · ${deposit.amount} ${deposit.asset}`,
      summary: `Rejected deposit ${deposit.ref}. Reason: ${reason}`,
      before,
      after: "rejected",
    });
    note(admin, deposit.userId, "Deposit could not be verified", `Deposit ${deposit.ref} was rejected. Reason: ${reason}. Contact support if you believe this is a mistake.`, "deposit", "/dashboard/deposit");
    refreshAll();
    return { ok: true, message: `Deposit ${deposit.ref} rejected.` };
  }
  return { ok: false, message: "Supabase mode only." };
}

/* ------------------------------------------------------------------ */
/* Withdrawals                                                         */
/* ------------------------------------------------------------------ */

export async function updateWithdrawalAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("withdrawals.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const payoutRef = String(formData.get("payoutRef") ?? "").trim();

  if (action === "reject" && !reason) return { ok: false, fieldErrors: { reason: "Add a rejection reason." } };
  if (action === "record_payout" && !payoutRef) return { ok: false, fieldErrors: { payoutRef: "Enter the payout transaction reference." } };

  if (isDemoMode()) {
    const db = getDb();
    const w = db.withdrawals.find((x) => x.id === id);
    if (!w) return { ok: false, message: "Withdrawal not found." };
    if (!adminCanSeeCustomer(admin, w.userId)) return { ok: false, message: "Withdrawal is outside your referral book." };
    if (["completed", "rejected"].includes(w.status)) return { ok: false, message: "This withdrawal is already final." };

    const before = w.status;
    let next: WithdrawalStatus = w.status;
    let auditAction = "withdrawal.updated";
    let summary = "";
    let notifTitle = "Withdrawal update";
    let notifBody = "";

    if (action === "process") {
      next = "processing";
      auditAction = "withdrawal.approved";
      summary = `Approved withdrawal ${w.ref} for payout ($${w.usdValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}).`;
      notifTitle = "Withdrawal approved for payout";
      notifBody = `Your withdrawal ${w.ref} has been approved and is being processed.`;
    } else if (action === "request_verification") {
      next = "verification_required";
      auditAction = "withdrawal.verification_requested";
      summary = `Requested additional verification for withdrawal ${w.ref}${reason ? `. Note: ${reason}` : ""}.`;
      notifTitle = "Additional verification needed";
      notifBody = `Withdrawal ${w.ref} needs additional verification before payout.${reason ? ` ${reason}` : " A compliance officer will contact you."}`;
    } else if (action === "record_payout") {
      if (w.status !== "processing") return { ok: false, message: "Approve the withdrawal for payout before recording a payout reference." };
      next = "completed";
      w.payoutRef = payoutRef;
      // Settle the hold: the held funds leave the wallet.
      const payoutWallet = db.wallets.find((x) => x.userId === w.userId);
      const payoutAsset = payoutWallet?.assets.find((a) => a.coin === w.asset);
      if (payoutAsset) payoutAsset.locked = Math.max(0, Number((payoutAsset.locked - w.amount).toFixed(8)));
      auditAction = "withdrawal.payout_recorded";
      summary = `Recorded payout reference ${payoutRef} for ${w.ref}.`;
      notifTitle = "Withdrawal completed";
      notifBody = `Your withdrawal ${w.ref} has been paid. Payout reference: ${payoutRef}.`;
    } else if (action === "reject") {
      if (!["pending", "verification_required", "processing"].includes(w.status)) {
        return { ok: false, message: "This withdrawal can no longer be rejected." };
      }
      next = "rejected";
      w.rejectionReason = reason;
      // Return held funds to available balance
      const wallet = db.wallets.find((x) => x.userId === w.userId);
      const asset = wallet?.assets.find((a) => a.coin === w.asset);
      if (asset) {
        asset.locked = Math.max(0, Number((asset.locked - w.amount).toFixed(8)));
        asset.available = Number((asset.available + w.amount).toFixed(8));
      }
      auditAction = "withdrawal.rejected";
      summary = `Rejected withdrawal ${w.ref}. Reason: ${reason}`;
      notifTitle = "Withdrawal rejected";
      notifBody = `Your withdrawal ${w.ref} was rejected and the held amount was returned to your available balance. Reason: ${reason}`;
    } else {
      return { ok: false, message: "Unknown withdrawal action." };
    }

    w.status = next;
    w.updatedAt = new Date().toISOString();
    w.reviewedBy = admin.id;

    // Sync the ledger-facing transaction status
    for (const t of db.transactions) {
      if (t.relatedRef === w.ref && t.type === "withdrawal") {
        t.status = next === "completed" ? "completed" : next === "rejected" ? "rejected" : next === "processing" ? "processing" : "pending";
      }
    }

    logAdminAction(admin, {
      action: auditAction,
      targetType: "withdrawal",
      targetId: w.id,
      targetLabel: `${w.ref} · ${w.amount} ${w.asset}`,
      summary,
      before,
      after: next,
    });
    note(admin, w.userId, notifTitle, notifBody, "withdrawal", "/dashboard/withdraw");
    refreshAll();
    return { ok: true, message: `Withdrawal ${w.ref} updated to ${next.replace(/_/g, " ")}.` };
  }
  return { ok: false, message: "Supabase mode: use the withdrawal workflow RPCs." };
}

/* ------------------------------------------------------------------ */
/* Finance adjustments                                                 */
/* ------------------------------------------------------------------ */

export async function postAdjustmentAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("finance.adjust");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const customerId = String(formData.get("customerId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const reason = String(formData.get("reason") ?? "").trim();
  if (!amount || !Number.isFinite(amount)) return { ok: false, fieldErrors: { amount: "Enter a non-zero adjustment amount (negative to debit)." } };
  if (reason.length < 5) return { ok: false, fieldErrors: { reason: "Describe why this adjustment is being posted." } };
  if (!adminCanSeeCustomer(admin, customerId)) return { ok: false, message: "Customer is outside your referral book." };

  if (isDemoMode()) {
    const db = getDb();
    const customer = getProfile(customerId);
    const wallet = db.wallets.find((w) => w.userId === customerId);
    const usd = wallet?.assets.find((a) => a.coin === "USD");
    if (!customer || !usd) return { ok: false, message: "Customer wallet not found." };
    if (usd.available + amount < 0) return { ok: false, message: "Adjustment would make the available balance negative." };
    usd.available = Number((usd.available + amount).toFixed(2));
    const tx: Transaction = {
      id: `txn_adj_${Date.now().toString(36)}`,
      ref: `TX-AD${String(db.transactions.length + 1).padStart(5, "0")}`,
      userId: customerId,
      type: "adjustment",
      coin: "USD",
      amount,
      usdValue: amount,
      status: "completed",
      createdAt: new Date().toISOString(),
      description: `Manual adjustment · ${reason}`,
    };
    db.transactions.unshift(tx);
    logAdminAction(admin, {
      action: "financial.adjustment",
      targetType: "wallet",
      targetId: customerId,
      targetLabel: `${customer.fullName} · ${amount > 0 ? "+" : ""}$${amount.toFixed(2)}`,
      summary: `Posted manual adjustment of ${amount > 0 ? "+" : ""}$${amount.toFixed(2)} to ${customer.fullName}. Reason: ${reason}`,
      before: `$${(usd.available - amount).toFixed(2)}`,
      after: `$${usd.available.toFixed(2)}`,
    });
    note(admin, customerId, "Wallet adjustment posted", `A manual adjustment of ${amount > 0 ? "+" : ""}$${amount.toFixed(2)} was posted to your cash balance. Reason: ${reason}.`, "system", "/dashboard/transactions");
    refreshAll();
    return { ok: true, message: `Adjustment of ${amount > 0 ? "+" : ""}$${amount.toFixed(2)} posted.` };
  }
  return { ok: false, message: "Supabase mode only." };
}

/* ------------------------------------------------------------------ */
/* Notifications broadcast                                             */
/* ------------------------------------------------------------------ */

export async function sendNotificationAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("notifications.send");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const audience = String(formData.get("audience") ?? "my-customers");
  const errors: Record<string, string> = {};
  if (title.length < 4) errors.title = "Enter a short notification title.";
  if (body.length < 10) errors.body = "Write a clear message (10+ characters).";
  if (audience === "all-customers" && admin.role !== "super_admin") errors.audience = "Only the super administrator can notify all customers.";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  if (isDemoMode()) {
    const db = getDb();
    const targets =
      audience === "all-customers"
        ? db.profiles.filter((p) => p.role === "customer" && p.status === "active")
        : db.profiles.filter((p) => p.role === "customer" && p.id && getCustomersFor(admin).includes(p.id));
    for (const t of targets) {
      pushNotification({ userId: t.id, audience: "customer", title, body, type: "announcement", href: "/dashboard/notifications" });
    }
    logAdminAction(admin, {
      action: "notification.sent",
      targetType: "notification",
      targetId: "broadcast",
      targetLabel: audience === "all-customers" ? "All active customers" : `Customers under ${admin.fullName}`,
      summary: `Sent notification "${title}" to ${targets.length} customer${targets.length === 1 ? "" : "s"}.`,
      after: `${targets.length} recipients`,
    });
    refreshAll();
    return { ok: true, message: `Notification delivered to ${targets.length} customer${targets.length === 1 ? "" : "s"}.` };
  }
  return { ok: false, message: "Supabase mode only." };
}

function getCustomersFor(admin: Profile) {
  const db = getDb();
  return db.profiles.filter((p) => p.role === "customer" && (admin.role === "super_admin" || p.adminId === admin.id)).map((p) => p.id);
}

/* ------------------------------------------------------------------ */
/* Support tickets                                                     */
/* ------------------------------------------------------------------ */

export async function replyTicketAdminAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("support.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const ticketId = String(formData.get("ticketId") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  const status = String(formData.get("status") ?? "") as TicketStatus | "";
  if (message.length < 2) return { ok: false, fieldErrors: { message: "Write a reply before sending." } };
  if (isDemoMode()) {
    const db = getDb();
    const ticket = db.tickets.find((t) => t.id === ticketId);
    if (!ticket) return { ok: false, message: "Ticket not found." };
    if (!adminCanSeeCustomer(admin, ticket.userId)) return { ok: false, message: "Ticket is outside your referral book." };
    const before = ticket.status;
    const now = new Date().toISOString();
    ticket.messages.push({
      id: `msg_${Date.now().toString(36)}`,
      authorType: "admin",
      authorName: `${admin.fullName} · ${admin.role === "support" ? "Customer Support" : admin.role.replace(/_/g, " ")}`,
      body: message,
      createdAt: now,
    });
    if (status && ["open", "pending", "resolved", "closed"].includes(status)) ticket.status = status;
    ticket.updatedAt = now;
    logAdminAction(admin, {
      action: "ticket.replied",
      targetType: "ticket",
      targetId: ticket.id,
      targetLabel: `${ticket.ref} · ${ticket.subject}`,
      summary: `Replied to ${ticket.ref}${status && status !== before ? ` and changed status to ${status}` : ""}.`,
      before,
      after: ticket.status,
    });
    note(admin, ticket.userId, `Support replied to ${ticket.ref}`, message.slice(0, 140), "system", `/dashboard/support/${ticket.id}`);
    refreshAll();
    return { ok: true, message: `Reply sent to ${ticket.ref}.` };
  }
  return { ok: false, message: "Supabase mode only." };
}

export async function updateTicketStatusAction(formData: FormData) {
  const g = await guard("support.manage");
  if ("error" in g) return;
  const admin = g.admin;
  if (!isDemoMode()) return;
  const db = getDb();
  const ticket = db.tickets.find((t) => t.id === String(formData.get("ticketId")));
  const status = String(formData.get("status")) as TicketStatus;
  if (!ticket || !["open", "pending", "resolved", "closed"].includes(status)) return;
  if (!adminCanSeeCustomer(admin, ticket.userId)) return;
  const before = ticket.status;
  ticket.status = status;
  ticket.updatedAt = new Date().toISOString();
  logAdminAction(admin, {
    action: "ticket.status_changed",
    targetType: "ticket",
    targetId: ticket.id,
    targetLabel: `${ticket.ref} · ${ticket.subject}`,
    summary: `Changed ${ticket.ref} status from ${before} to ${status}.`,
    before,
    after: status,
  });
  refreshAll();
}

/* ------------------------------------------------------------------ */
/* Admin users                                                         */
/* ------------------------------------------------------------------ */

export async function createAdminAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("admins.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const role = String(formData.get("role") ?? "support") as AdminRole;
  const customCode = String(formData.get("referralCode") ?? "").trim().toUpperCase();
  const errors: Record<string, string> = {};
  if (fullName.split(/\s+/).filter(Boolean).length < 2) errors.fullName = "Enter the admin's first and last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid work email.";
  if (!ADMIN_ROLES.includes(role)) errors.role = "Choose a valid administrator role.";
  if (customCode && !/^[A-Z0-9-]{6,20}$/.test(customCode)) errors.referralCode = "Use 6–20 characters: A–Z, 0–9 and dashes.";

  if (isDemoMode()) {
    const db = getDb();
    if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
      return { ok: false, fieldErrors: { email: "An account with that email already exists." } };
    }
    const generated = customCode || `MC-${role.split("_")[0].slice(0, 3).toUpperCase()}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    if (db.profiles.some((p) => p.referralCode?.toUpperCase() === generated)) {
      return { ok: false, fieldErrors: { referralCode: "That referral code is already assigned. Choose another." } };
    }
    const seq = db.profiles.length + 1;
    const profile: Profile = {
      id: `adm_${Date.now().toString(36)}`,
      role,
      fullName,
      email,
      phone: phone || "—",
      country: "Nigeria",
      adminId: null,
      referralCode: generated,
      status: "active",
      kycStatus: "verified",
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      twoFactorEnabled: true,
      notificationPrefs: { emailDeposits: true, emailWithdrawals: true, emailMining: true, emailContract: true, productUpdates: false },
      avatarTone: seq % 7,
      adminNote: `Appointed by ${admin.fullName}.`,
    };
    db.profiles.push(profile);
    setCredential(email, DEMO_PASSWORD);
    logAdminAction(admin, {
      action: "admin.created",
      targetType: "admin",
      targetId: profile.id,
      targetLabel: fullName,
      summary: `Appointed ${fullName} as ${role.replace(/_/g, " ")} with referral code ${generated}.`,
      after: `${role} · ${generated}`,
    });
    refreshAll();
    redirect(`/admin/users?saved=${encodeURIComponent(fullName)}&code=${encodeURIComponent(generated)}`);
  }
  return { ok: false, message: "Supabase mode: admin invitations are sent through the admin_invites RPC." };
}

export async function updateAdminAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("admins.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const adminId = String(formData.get("adminId") ?? "");
  const role = String(formData.get("role") ?? "") as AdminRole;
  const status = String(formData.get("status") ?? "") as Profile["status"];
  if (!ADMIN_ROLES.includes(role)) return { ok: false, message: "Choose a valid role." };
  if (!["active", "suspended"].includes(status)) return { ok: false, message: "Choose a valid status." };
  if (isDemoMode()) {
    const db = getDb();
    const target = db.profiles.find((p) => p.id === adminId && p.role !== "customer");
    if (!target) return { ok: false, message: "Administrator not found." };
    if (target.id === admin.id) return { ok: false, message: "You cannot change your own role or status." };
    if (target.role === "super_admin" && (role !== "super_admin" || status !== "active")) {
      const supers = db.profiles.filter((p) => p.role === "super_admin" && p.status === "active");
      if (supers.length <= 1) return { ok: false, message: "At least one active super administrator is required." };
    }
    const before = `${target.role} · ${target.status}`;
    target.role = role;
    target.status = status;
    logAdminAction(admin, {
      action: "admin.updated",
      targetType: "admin",
      targetId: target.id,
      targetLabel: target.fullName,
      summary: `Updated ${target.fullName} to ${role.replace(/_/g, " ")} (${status}).`,
      before,
      after: `${role} · ${status}`,
    });
    refreshAll();
    return { ok: true, message: `${target.fullName} updated.` };
  }
  return { ok: false, message: "Supabase mode only." };
}

export async function toggleAdminStatusAction(formData: FormData) {
  const g = await guard("admins.manage");
  if ("error" in g) return;
  const admin = g.admin;
  if (!isDemoMode()) return;
  const db = getDb();
  const target = db.profiles.find((p) => p.id === String(formData.get("adminId")) && p.role !== "customer");
  if (!target || target.id === admin.id) return;
  const before = target.status;
  const next = before === "active" ? "suspended" : "active";
  if (target.role === "super_admin" && next === "suspended") {
    const supers = db.profiles.filter((p) => p.role === "super_admin" && p.status === "active");
    if (supers.length <= 1) return;
  }
  target.status = next;
  logAdminAction(admin, {
    action: next === "suspended" ? "admin.suspended" : "admin.reactivated",
    targetType: "admin",
    targetId: target.id,
    targetLabel: target.fullName,
    summary: `${next === "suspended" ? "Suspended" : "Reactivated"} administrator ${target.fullName}.`,
    before,
    after: next,
  });
  refreshAll();
}

/* ------------------------------------------------------------------ */
/* Roles & permissions                                                 */
/* ------------------------------------------------------------------ */

export async function saveRolePermissionsAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("roles.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const roleId = String(formData.get("roleId") ?? "") as AdminRole;
  if (isDemoMode()) {
    const db = getDb();
    const role = db.roles.find((r) => r.id === roleId);
    if (!role) return { ok: false, message: "Role not found." };
    if (roleId === "super_admin") return { ok: false, message: "The super administrator always retains every permission." };
    const selected = formData.getAll("perm").map(String).filter((p) => ALL_PERMISSION_KEYS.includes(p));
    const before = role.permissions.slice().sort().join(", ");
    role.permissions = selected;
    const after = selected.slice().sort().join(", ");
    if (before !== after) {
      logAdminAction(admin, {
        action: "role.permissions_updated",
        targetType: "role",
        targetId: role.id,
        targetLabel: role.name,
        summary: `Updated permissions for ${role.name} (${selected.length} of ${ALL_PERMISSION_KEYS.length} enabled).`,
        before: before || "none",
        after: after || "none",
      });
    }
    refreshAll();
    return { ok: true, message: `${role.name} permissions saved.` };
  }
  return { ok: false, message: "Supabase mode only." };
}

/* ------------------------------------------------------------------ */
/* System settings                                                     */
/* ------------------------------------------------------------------ */

function readBool(fd: FormData, key: string) {
  return fd.get(key) === "on" || fd.get(key) === "true";
}
function readNum(fd: FormData, key: string, fallback: number) {
  const n = Number(fd.get(key));
  return Number.isFinite(n) ? n : fallback;
}

export async function saveSettingsAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("settings.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  const section = String(formData.get("section") ?? "");
  if (!isDemoMode()) return { ok: false, message: "Supabase mode only." };
  const db = getDb();
  const s: PlatformSettings = db.settings;
  const before = JSON.stringify(s);
  let summary = "";

  if (section === "platform") {
    const name = String(formData.get("platformName") ?? "").trim();
    const email = String(formData.get("supportEmail") ?? "").trim();
    if (name.length < 2) return { ok: false, fieldErrors: { platformName: "Enter the platform name." } };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, fieldErrors: { supportEmail: "Enter a valid support email." } };
    s.platformName = name;
    s.supportEmail = email;
    s.maintenanceMode = readBool(formData, "maintenanceMode");
    s.maintenanceMessage = String(formData.get("maintenanceMessage") ?? "").trim() || s.maintenanceMessage;
    summary = `Updated platform settings${s.maintenanceMode ? " (maintenance mode ON)" : ""}.`;
  } else if (section === "payments") {
    s.deposit.cryptoEnabled = readBool(formData, "cryptoEnabled");
    s.deposit.bankEnabled = readBool(formData, "bankEnabled");
    s.deposit.minCryptoUsd = readNum(formData, "minCryptoUsd", s.deposit.minCryptoUsd);
    s.deposit.minBankUsd = readNum(formData, "minBankUsd", s.deposit.minBankUsd);
    s.withdraw.minUsd = readNum(formData, "minUsd", s.withdraw.minUsd);
    s.withdraw.maxUsdDaily = readNum(formData, "maxUsdDaily", s.withdraw.maxUsdDaily);
    s.withdraw.cryptoFeePct = readNum(formData, "cryptoFeePct", s.withdraw.cryptoFeePct);
    s.withdraw.bankFeeFlat = readNum(formData, "bankFeeFlat", s.withdraw.bankFeeFlat);
    s.withdraw.processingHours = readNum(formData, "processingHours", s.withdraw.processingHours);
    s.withdraw.require2fa = readBool(formData, "require2fa");
    s.bank.bankName = String(formData.get("bankName") ?? s.bank.bankName).trim();
    s.bank.accountName = String(formData.get("accountName") ?? s.bank.accountName).trim();
    s.bank.accountNumber = String(formData.get("accountNumber") ?? s.bank.accountNumber).trim();
    s.bank.referencePrefix = String(formData.get("referencePrefix") ?? s.bank.referencePrefix).trim().toUpperCase();
    summary = `Updated deposit, withdrawal and bank payment configuration (withdraw min $${s.withdraw.minUsd}, daily cap $${s.withdraw.maxUsdDaily}).`;
  } else if (section === "rental") {
    s.rental.serviceFeePct = readNum(formData, "serviceFeePct", s.rental.serviceFeePct);
    s.rental.minDurationDays = Math.round(readNum(formData, "minDurationDays", s.rental.minDurationDays));
    s.rental.maxDurationDays = Math.round(readNum(formData, "maxDurationDays", s.rental.maxDurationDays));
    s.rental.earlyTerminationFeePct = readNum(formData, "earlyTerminationFeePct", s.rental.earlyTerminationFeePct);
    s.rental.autoRenew = readBool(formData, "autoRenew");
    s.mining.payoutFrequency = String(formData.get("payoutFrequency") ?? s.mining.payoutFrequency);
    s.mining.discrepancyThresholdPct = readNum(formData, "discrepancyThresholdPct", s.mining.discrepancyThresholdPct);
    s.mining.poolUrl = String(formData.get("poolUrl") ?? s.mining.poolUrl).trim();
    s.mining.workerPrefix = String(formData.get("workerPrefix") ?? s.mining.workerPrefix).trim();
    s.mining.maintenanceWindow = String(formData.get("maintenanceWindow") ?? s.mining.maintenanceWindow).trim();
    if (s.rental.maxDurationDays < s.rental.minDurationDays) {
      return { ok: false, fieldErrors: { maxDurationDays: "Maximum duration must be at least the minimum." } };
    }
    summary = `Updated rental & mining configuration (service fee ${s.rental.serviceFeePct}%, duration ${s.rental.minDurationDays}–${s.rental.maxDurationDays} days).`;
  } else if (section === "security") {
    s.security.sessionTimeoutMinutes = Math.round(readNum(formData, "sessionTimeoutMinutes", s.security.sessionTimeoutMinutes));
    s.security.maxLoginAttempts = Math.round(readNum(formData, "maxLoginAttempts", s.security.maxLoginAttempts));
    s.security.lockoutMinutes = Math.round(readNum(formData, "lockoutMinutes", s.security.lockoutMinutes));
    s.security.requireAdmin2fa = readBool(formData, "requireAdmin2fa");
    s.security.passwordMinLength = Math.round(readNum(formData, "passwordMinLength", s.security.passwordMinLength));
    s.notifications.emailOnDeposit = readBool(formData, "emailOnDeposit");
    s.notifications.emailOnWithdrawal = readBool(formData, "emailOnWithdrawal");
    s.notifications.emailOnMiningPayout = readBool(formData, "emailOnMiningPayout");
    s.notifications.emailOnContractEnd = readBool(formData, "emailOnContractEnd");
    summary = "Updated security and notification configuration.";
  } else {
    return { ok: false, message: "Unknown settings section." };
  }

  logAdminAction(admin, {
    action: "settings.updated",
    targetType: "settings",
    targetId: section,
    targetLabel: `${section} settings`,
    summary,
    before: before.slice(0, 180),
    after: JSON.stringify(s).slice(0, 180),
  });
  refreshAll();
  return { ok: true, message: "Settings saved." };
}

export async function updateNetworkAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("settings.manage");
  if ("error" in g) return g.error;
  const admin = g.admin;
  if (!isDemoMode()) return { ok: false, message: "Supabase mode only." };
  const db = getDb();
  const net = db.settings.networks.find((n) => n.id === String(formData.get("id")));
  if (!net) return { ok: false, message: "Network not found." };
  const before = `${net.enabled ? "enabled" : "disabled"} · min ${net.minDeposit} · fee ${net.withdrawalFee} · ${net.minConfirmations} conf`;
  net.enabled = readBool(formData, "enabled");
  net.minConfirmations = Math.round(readNum(formData, "minConfirmations", net.minConfirmations));
  net.minDeposit = readNum(formData, "minDeposit", net.minDeposit);
  net.withdrawalFee = readNum(formData, "withdrawalFee", net.withdrawalFee);
  net.depositAddress = String(formData.get("depositAddress") ?? net.depositAddress).trim();
  const after = `${net.enabled ? "enabled" : "disabled"} · min ${net.minDeposit} · fee ${net.withdrawalFee} · ${net.minConfirmations} conf`;
  logAdminAction(admin, {
    action: "settings.updated",
    targetType: "network",
    targetId: net.id,
    targetLabel: `${net.coin} · ${net.name}`,
    summary: `Updated ${net.coin} network configuration.`,
    before,
    after,
  });
  refreshAll();
  return { ok: true, message: `${net.coin} network updated.` };
}

export async function resetDemoDataAction() {
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") return;
  const { resetDb } = await import("../demo/store");
  resetDb();
  refreshAll();
  redirect("/admin?reset=1");
}
