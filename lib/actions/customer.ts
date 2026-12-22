"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { DEMO_OTP } from "../constants";
import { getSessionUser, isDemoMode } from "../auth";
import { getCredentialHash, getDb, setCredential } from "../demo/store";
import { verifyPassword } from "../auth-crypto";
import { logActivity, pushNotification } from "../demo/log";
import { quoteRental } from "../rental";
import { supabaseAdmin } from "../supabase/admin";
import {
  assetBalance,
  coinPrice,
  getMachine,
  getProfile,
  getSettings,
  getTicketForUser,
} from "../repo";
import type {
  BankAccount,
  ContactMessage,
  ContactTopic,
  Contract,
  Deposit,
  PayoutAddress,
  SupportTicket,
  Transaction,
  Withdrawal,
} from "../types";

export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  code?: string;
} | null;

function nowIso() {
  return new Date().toISOString();
}

function nextRef(prefix: string, existing: string[], pad = 5) {
  const nums = existing
    .map((r) => Number(String(r).replace(/\D/g, "")))
    .filter((n) => Number.isFinite(n));
  const next = (nums.length ? Math.max(...nums) : 1000) + 1;
  return `${prefix}-${String(next).padStart(pad, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Rent a machine                                                      */
/* ------------------------------------------------------------------ */

export async function rentMachineAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "customer") return { ok: false, message: "Sign in to rent mining capacity." };
  if (user.status !== "active") return { ok: false, message: "Your account must be active before you can start a contract." };

  const machineId = String(formData.get("machineId") ?? "");
  const capacityRaw = Number(formData.get("capacity") ?? 0);
  const days = Math.round(Number(formData.get("days") ?? 0));
  const agree = formData.get("agree");
  const machine = getMachine(machineId);
  if (!machine) return { ok: false, message: "That machine is no longer available." };

  const settings = getSettings();
  const quote = quoteRental(machine, capacityRaw, days, settings, coinPrice(machine.coin, settings));
  if (!quote.valid) return { ok: false, message: quote.error ?? "Review your rental configuration." };
  if (!agree) return { ok: false, message: "Confirm that you have read the contract terms and risk disclosure." };

  if (isDemoMode()) {
    const db = getDb();
    const usd = assetBalance(user.id, "USD");
    if (usd.available < quote.total) {
      return {
        ok: false,
        code: "INSUFFICIENT_FUNDS",
        message: `Your available cash balance is $${usd.available.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} but this contract costs $${quote.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. Deposit funds to continue.`,
      };
    }
    if (machine.availableCapacity < quote.capacity) {
      return { ok: false, message: `Only ${machine.availableCapacity} ${machine.capacityUnit} remains available.` };
    }

    const wallet = db.wallets.find((w) => w.userId === user.id)!;
    const usdAsset = wallet.assets.find((a) => a.coin === "USD")!;
    usdAsset.available = Math.round((usdAsset.available - quote.total) * 100) / 100;
    usdAsset.locked = Math.round((usdAsset.locked + quote.total) * 100) / 100;
    machine.availableCapacity = Math.round((machine.availableCapacity - quote.capacity) * 100) / 100;

    const start = new Date();
    const end = new Date(start.getTime() + quote.days * 86_400_000);
    const seq = db.contracts.length + 1;
    const code = `MC-CT-${start.getUTCFullYear()}-${String(seq).padStart(4, "0")}`;
    const id = `ctr_new_${Date.now().toString(36)}`;
    const contract: Contract = {
      id,
      code,
      userId: user.id,
      machineId: machine.id,
      machineName: machine.name,
      coin: machine.coin,
      capacity: quote.capacity,
      capacityUnit: machine.capacityUnit,
      durationDays: quote.days,
      pricePerUnitDay: machine.pricePerUnitDay,
      totalCost: quote.total,
      serviceFee: quote.serviceFee,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      status: "active",
      accumulatedCoin: 0,
      accumulatedUsd: 0,
      createdAt: start.toISOString(),
      payoutFrequency: settings.mining.payoutFrequency,
      lockedRemaining: quote.total,
    };
    db.contracts.unshift(contract);

    const tx: Transaction = {
      id: `txn_new_${Date.now().toString(36)}`,
      ref: nextRef("TX-R", db.transactions.map((t) => t.ref)),
      userId: user.id,
      type: "rental",
      coin: "USD",
      amount: quote.total,
      usdValue: quote.total,
      status: "completed",
      createdAt: start.toISOString(),
      description: `${machine.name} · ${quote.capacity} ${machine.capacityUnit} × ${quote.days} days`,
      relatedRef: code,
    };
    db.transactions.unshift(tx);

    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "rental",
      action: "Mining contract activated",
      description: `Rented ${quote.capacity} ${machine.capacityUnit} on ${machine.name} for ${quote.days} days (${code}).`,
      relatedRef: code,
    });
    pushNotification({
      userId: user.id,
      audience: "customer",
      title: "Contract activated",
      body: `${machine.name} · ${quote.capacity} ${machine.capacityUnit} for ${quote.days} days is now active. Contract ${code}.`,
      type: "contract",
      href: `/dashboard/contracts/${id}`,
    });
    if (user.adminId) {
      pushNotification({
        userId: user.adminId,
        audience: "admin",
        title: "New contract in your book",
        body: `${user.fullName} rented ${quote.capacity} ${machine.capacityUnit} on ${machine.name} for ${quote.days} days (${code}).`,
        type: "contract",
        href: `/admin/contracts/${id}`,
      });
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin", "layout");
    redirect(`/dashboard/contracts/${id}?rented=1`);
  }

  return { ok: false, message: "Supabase mode requires the rental RPC. Run the migration and try again." };
}

/* ------------------------------------------------------------------ */
/* Deposits                                                            */
/* ------------------------------------------------------------------ */

export async function createDepositAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "customer") return { ok: false, message: "Sign in to create a deposit." };
  if (user.status !== "active") return { ok: false, message: "Your account must be active to deposit." };

  const method = String(formData.get("method") ?? "crypto") as "crypto" | "bank";
  const asset = String(formData.get("asset") ?? "USDT") as Deposit["asset"];
  const networkId = String(formData.get("networkId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const proofName = String(formData.get("proofName") ?? "").trim();

  const settings = getSettings();
  if (amount <= 0 || !Number.isFinite(amount)) {
    return { ok: false, fieldErrors: { amount: "Enter a deposit amount greater than zero." } };
  }
  const network = settings.networks.find((n) => n.id === networkId && n.enabled && n.coin === asset);
  if (method === "crypto") {
    if (!settings.deposit.cryptoEnabled) return { ok: false, message: "Crypto deposits are temporarily disabled." };
    if (!network) return { ok: false, fieldErrors: { networkId: "Select a supported network for this asset." } };
  } else if (!settings.deposit.bankEnabled) {
    return { ok: false, message: "Bank deposits are temporarily disabled." };
    }

  const usdValue = Math.round(amount * coinPrice(asset, settings) * 100) / 100;
  const minUsd = method === "crypto" ? settings.deposit.minCryptoUsd : settings.deposit.minBankUsd;
  if (usdValue < minUsd) {
    return {
      ok: false,
      fieldErrors: { amount: `Minimum deposit is $${minUsd}${method === "crypto" ? ` (≈ ${(minUsd / coinPrice(asset, settings)).toFixed(6)} ${asset})` : ""}.` },
    };
  }

  if (isDemoMode()) {
    const db = getDb();
    const seq = db.deposits.length + 1;
    const ref = `DEP-${String(8400 + seq + 40).padStart(6, "0")}`;
    const deposit: Deposit = {
      id: `dep_new_${Date.now().toString(36)}`,
      ref,
      userId: user.id,
      method,
      asset: method === "bank" ? "USD" : asset,
      network: method === "crypto" ? network!.name : null,
      amount,
      usdValue,
      status: "pending",
      address: method === "crypto" ? network!.depositAddress : null,
      txHash: null,
      confirmations: 0,
      requiredConfirmations: method === "crypto" ? network!.minConfirmations : 0,
      bankName: method === "bank" ? settings.bank.bankName : null,
      bankReference: method === "bank" ? `${settings.bank.referencePrefix}-${ref.replace("DEP-", "")}` : null,
      proofName: method === "bank" ? proofName || null : null,
      createdAt: nowIso(),
      reviewedAt: null,
      reviewedBy: null,
      adminId: user.adminId,
    };
    db.deposits.unshift(deposit);

    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "deposit",
      action: "Deposit initiated",
      description: `${method === "crypto" ? `Crypto deposit of ${amount} ${asset} on ${network!.name}` : `Bank deposit of $${amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`} submitted (${ref}).`,
      relatedRef: ref,
    });
    pushNotification({
      userId: user.id,
      audience: "customer",
      title: "Deposit request submitted",
      body: `${method === "crypto" ? `${amount} ${asset}` : `$${amount.toFixed(2)}`} is pending confirmation. Reference ${ref}.`,
      type: "deposit",
      href: "/dashboard/deposit",
    });
    if (user.adminId) {
      pushNotification({
        userId: user.adminId,
        audience: "admin",
        title: "New deposit awaiting verification",
        body: `${user.fullName} submitted a ${method} deposit (${ref}).`,
        type: "deposit",
        href: "/admin/deposits",
      });
    }
    const finance = db.profiles.find((p) => p.role === "finance_admin");
    if (finance) {
      pushNotification({
        userId: finance.id,
        audience: "admin",
        title: "Deposit in verification queue",
        body: `${user.fullName} · ${method === "crypto" ? `${amount} ${asset}` : `$${amount.toFixed(2)}`} · ${ref}`,
        type: "deposit",
        href: "/admin/deposits",
      });
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin", "layout");
    redirect(`/dashboard/deposit?submitted=${encodeURIComponent(ref)}`);
  }

  return { ok: false, message: "Supabase mode requires the deposits RPC. Run the migration and try again." };
}

/* ------------------------------------------------------------------ */
/* Withdrawals                                                         */
/* ------------------------------------------------------------------ */

export async function createWithdrawalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "customer") return { ok: false, message: "Sign in to request a withdrawal." };
  if (user.status === "suspended") return { ok: false, message: "Suspended accounts cannot withdraw." };
  if (user.status === "restricted") return { ok: false, message: "Your account is restricted. Contact support to lift the restriction." };
  if (user.kycStatus !== "verified") return { ok: false, message: "Complete identity verification before requesting a withdrawal." };

  const method = String(formData.get("method") ?? "crypto") as "crypto" | "bank";
  const assetRaw = String(formData.get("asset") ?? "USDT") as Withdrawal["asset"];
  const networkId = String(formData.get("networkId") ?? "");
  const address = String(formData.get("address") ?? "").trim();
  const bankAccountId = String(formData.get("bankAccountId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");

  const settings = getSettings();
  if (amount <= 0 || !Number.isFinite(amount)) return { ok: false, fieldErrors: { amount: "Enter an amount greater than zero." } };

  if (settings.withdraw.require2fa && code !== DEMO_OTP) {
    return { ok: false, fieldErrors: { code: "Enter the 6-digit security code. Demo code: 123456." } };
  }

  let destination = "";
  let networkName: string | null = null;
  let fee = 0;
  let asset: Withdrawal["asset"] = assetRaw;

  if (method === "crypto") {
    const network = settings.networks.find((n) => n.id === networkId && n.enabled && n.coin === assetRaw);
    if (!network) return { ok: false, fieldErrors: { networkId: "Select a supported network." } };
    if (address.length < 20) return { ok: false, fieldErrors: { address: "Enter a valid destination wallet address." } };
    destination = address;
    networkName = network.name;
    fee = Math.round(Math.max(amount * (settings.withdraw.cryptoFeePct / 100), 0.0001) * 1e6) / 1e6;
  } else {
    asset = "USD";
    const bank = getDb().bankAccounts.find((b) => b.id === bankAccountId && b.userId === user.id);
    if (!bank) return { ok: false, fieldErrors: { bankAccountId: "Select a saved bank account." } };
    destination = `${bank.bankName} •••• ${bank.accountNumber.slice(-4)}`;
    fee = settings.withdraw.bankFeeFlat;
  }

  const usdValue = Math.round(amount * coinPrice(asset, settings) * 100) / 100;
  if (usdValue < settings.withdraw.minUsd) {
    return { ok: false, fieldErrors: { amount: `Minimum withdrawal is $${settings.withdraw.minUsd}.` } };
  }
  if (amount - fee <= 0) return { ok: false, fieldErrors: { amount: "Amount must be greater than the network/processing fee." } };

  if (isDemoMode()) {
    const db = getDb();
    const balance = assetBalance(user.id, asset);
    if (balance.available < amount) {
      return {
        ok: false,
        code: "INSUFFICIENT_FUNDS",
        message: `Your available ${asset} balance is ${balance.available} but you requested ${amount}.`,
      };
    }
    const wallet = db.wallets.find((w) => w.userId === user.id)!;
    const assetRow = wallet.assets.find((a) => a.coin === asset)!;
    assetRow.available = Number((assetRow.available - amount).toFixed(8));
    assetRow.locked = Number((assetRow.locked + amount).toFixed(8));

    const ref = `WDR-${String(5300 + db.withdrawals.length + 1).padStart(6, "0")}`;
    const withdrawal: Withdrawal = {
      id: `wdr_new_${Date.now().toString(36)}`,
      ref,
      userId: user.id,
      method,
      asset,
      network: networkName,
      amount,
      fee,
      netAmount: Number((amount - fee).toFixed(8)),
      usdValue,
      destination,
      status: "pending",
      twoFactorVerified: true,
      payoutRef: null,
      rejectionReason: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      reviewedBy: null,
      adminId: user.adminId,
    };
    db.withdrawals.unshift(withdrawal);

    const tx: Transaction = {
      id: `txn_new_${Date.now().toString(36)}`,
      ref: nextRef("TX-W", db.transactions.map((t) => t.ref)),
      userId: user.id,
      type: "withdrawal",
      coin: asset,
      amount,
      usdValue,
      status: "pending",
      createdAt: nowIso(),
      description: `${method === "crypto" ? "Crypto" : "Bank"} withdrawal to ${method === "crypto" ? `${address.slice(0, 8)}…${address.slice(-6)}` : destination}`,
      relatedRef: ref,
    };
    db.transactions.unshift(tx);

    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "withdrawal",
      action: "Withdrawal requested",
      description: `${method === "crypto" ? "Crypto" : "Bank"} withdrawal of ${amount} ${asset} ($${usdValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}) · ${ref}.`,
      relatedRef: ref,
    });
    pushNotification({
      userId: user.id,
      audience: "customer",
      title: "Withdrawal request received",
      body: `${amount} ${asset} is now pending review. You will be notified when the status changes. Reference ${ref}.`,
      type: "withdrawal",
      href: "/dashboard/withdraw",
    });
    const finance = db.profiles.find((p) => p.role === "finance_admin");
    if (finance) {
      pushNotification({
        userId: finance.id,
        audience: "admin",
        title: "Withdrawal awaiting approval",
        body: `${user.fullName} requested ${amount} ${asset} (${ref}).`,
        type: "withdrawal",
        href: "/admin/withdrawals",
      });
    }
    if (user.adminId) {
      pushNotification({
        userId: user.adminId,
        audience: "admin",
        title: "Withdrawal requested in your book",
        body: `${user.fullName} requested ${amount} ${asset} (${ref}).`,
        type: "withdrawal",
        href: "/admin/withdrawals",
      });
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin", "layout");
    redirect(`/dashboard/withdraw?submitted=${encodeURIComponent(ref)}`);
  }

  return { ok: false, message: "Supabase mode requires the withdrawals RPC. Run the migration and try again." };
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export async function markNotificationsReadAction() {
  const user = await getSessionUser();
  if (!user) return;
  if (!isDemoMode()) return;
  const db = getDb();
  for (const n of db.notifications) {
    if (n.audience === (user.role === "customer" ? "customer" : "admin") && (n.userId === user.id || n.userId === "all")) {
      n.read = true;
    }
  }
  revalidatePath(user.role === "customer" ? "/dashboard" : "/admin", "layout");
}

/* ------------------------------------------------------------------ */
/* Profile & settings                                                  */
/* ------------------------------------------------------------------ */

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expired. Sign in again." };
  if (user.status === "suspended") {
    return { ok: false, message: "This account is suspended. Contact support to resolve the restriction." };
  }
  if (user.status === "pending") {
    return { ok: false, message: "Verify your email address before updating your profile." };
  }
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim();
  const errors: Record<string, string> = {};
  if (fullName.split(/\s+/).filter(Boolean).length < 2) errors.fullName = "Enter your first and last name.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Enter a valid phone number.";
  if (!country) errors.country = "Select a country.";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  if (isDemoMode()) {
    const profile = getProfile(user.id);
    if (!profile) return { ok: false, message: "Profile not found." };
    const before = `${profile.fullName} · ${profile.phone} · ${profile.country}`;
    profile.fullName = fullName;
    profile.phone = phone;
    profile.country = country;
    logActivity({
      userId: user.id,
      actorName: fullName,
      actorType: user.role === "customer" ? "customer" : "admin",
      category: "account",
      action: "Profile updated",
      description: `Profile details changed (${before} → ${fullName} · ${phone} · ${country}).`,
    });
    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Profile details saved." };
  }
  return { ok: false, message: "Supabase mode: profile updates are handled by the profiles table policy." };
}

export async function updateNotificationPrefsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expired. Sign in again." };
  if (isDemoMode()) {
    const profile = getProfile(user.id);
    if (!profile) return { ok: false, message: "Profile not found." };
    profile.notificationPrefs = {
      emailDeposits: formData.get("emailDeposits") === "on",
      emailWithdrawals: formData.get("emailWithdrawals") === "on",
      emailMining: formData.get("emailMining") === "on",
      emailContract: formData.get("emailContract") === "on",
      productUpdates: formData.get("productUpdates") === "on",
    };
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: user.role === "customer" ? "customer" : "admin",
      category: "account",
      action: "Notification preferences updated",
      description: "Updated notification preferences.",
    });
    revalidatePath("/dashboard/profile");
    revalidatePath("/admin/settings");
    return { ok: true, message: "Notification preferences saved." };
  }
  return { ok: false, message: "Supabase mode: preferences are saved on the profiles row." };
}

export async function toggleTwoFactorAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expired. Sign in again." };
  const enable = String(formData.get("enable") ?? "") === "true";
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (enable && code && code !== DEMO_OTP) {
    return { ok: false, message: "Enter the correct 6-digit code. Demo code: 123456." };
  }
  if (isDemoMode()) {
    const profile = getProfile(user.id);
    if (!profile) return { ok: false, message: "Profile not found." };
    profile.twoFactorEnabled = enable;
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: user.role === "customer" ? "customer" : "admin",
      category: "security",
      action: enable ? "Two-factor authentication enabled" : "Two-factor authentication disabled",
      description: enable ? "2FA enabled for sign-in and withdrawals." : "2FA disabled on the account.",
    });
    pushNotification({
      userId: user.id,
      audience: user.role === "customer" ? "customer" : "admin",
      title: enable ? "Two-factor authentication enabled" : "Two-factor authentication disabled",
      body: enable ? "Withdrawals and new sign-ins will now require a 6-digit security code." : "If you didn't make this change, contact support immediately.",
      type: "security",
      href: user.role === "customer" ? "/dashboard/profile" : "/admin/settings",
    });
    revalidatePath("/dashboard/profile");
    revalidatePath("/admin/settings");
    return { ok: true, message: enable ? "Two-factor authentication is now on." : "Two-factor authentication is now off." };
  }
  return { ok: false, message: "Supabase mode: use supabase.auth.mfa for factor enrolment." };
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expired. Sign in again." };
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  const errors: Record<string, string> = {};
  if (!current) errors.currentPassword = "Enter your current password.";
  if (next.length < 8) errors.newPassword = "Use at least 8 characters.";
  else if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) errors.newPassword = "Include a letter and a number.";
  if (next !== confirm) errors.confirmPassword = "Passwords do not match.";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  if (isDemoMode()) {
    if (!verifyPassword(current, getCredentialHash(user.email))) {
      return { ok: false, fieldErrors: { currentPassword: "Your current password is incorrect." } };
    }
    setCredential(user.email, next);
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: user.role === "customer" ? "customer" : "admin",
      category: "security",
      action: "Password changed",
      description: "Account password was changed from profile settings.",
    });
    return { ok: true, message: "Password updated." };
  }
  return { ok: false, message: "Supabase mode: password change uses supabase.auth.updateUser." };
}

/* ------------------------------------------------------------------ */
/* Saved payment methods                                               */
/* ------------------------------------------------------------------ */

export async function addBankAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expired." };
  const bankName = String(formData.get("bankName") ?? "").trim();
  const accountName = String(formData.get("accountName") ?? "").trim();
  const accountNumber = String(formData.get("accountNumber") ?? "").replace(/\s/g, "");
  const currency = String(formData.get("currency") ?? "USD");
  const errors: Record<string, string> = {};
  if (!bankName) errors.bankName = "Enter the bank name.";
  if (accountName.split(/\s+/).filter(Boolean).length < 2) errors.accountName = "Enter the account holder's full name.";
  if (accountNumber.length < 6) errors.accountNumber = "Enter a valid account number.";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  if (isDemoMode()) {
    const db = getDb();
    const existing = db.bankAccounts.filter((b) => b.userId === user.id);
    const account: BankAccount = {
      id: `bank_new_${Date.now().toString(36)}`,
      userId: user.id,
      bankName,
      accountName,
      accountNumber,
      routingNumber: null,
      country: user.country,
      currency,
      isDefault: existing.length === 0,
    };
    db.bankAccounts.push(account);
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "account",
      action: "Bank account added",
      description: `Added bank account ${bankName} •••• ${accountNumber.slice(-4)}.`,
    });
    revalidatePath("/dashboard/withdraw");
    revalidatePath("/dashboard/profile");
    return { ok: true, message: `${bankName} account ending ${accountNumber.slice(-4)} saved.` };
  }
  return { ok: false, message: "Supabase mode: saved banks live in payout_methods." };
}

export async function removeBankAccountAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  if (isDemoMode()) {
    const db = getDb();
    const target = db.bankAccounts.find((b) => b.id === String(formData.get("id")) && b.userId === user.id);
    if (target) {
      db.bankAccounts = db.bankAccounts.filter((b) => b.id !== target.id);
      logActivity({
        userId: user.id,
        actorName: user.fullName,
        actorType: "customer",
        category: "account",
        action: "Bank account removed",
        description: `Removed saved bank account ${target.bankName} •••• ${target.accountNumber.slice(-4)}.`,
      });
    }
    revalidatePath("/dashboard/withdraw");
    revalidatePath("/dashboard/profile");
  }
}

export async function addPayoutAddressAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Session expired." };
  const coin = String(formData.get("coin") ?? "BTC") as PayoutAddress["coin"];
  const network = String(formData.get("network") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const label = String(formData.get("label") ?? "").trim() || "Saved address";
  const errors: Record<string, string> = {};
  if (!network) errors.network = "Select the network.";
  if (address.length < 20) errors.address = "Enter a valid wallet address for this asset.";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  if (isDemoMode()) {
    const db = getDb();
    const entry: PayoutAddress = {
      id: `pa_new_${Date.now().toString(36)}`,
      userId: user.id,
      coin,
      network,
      address,
      label,
    };
    db.payoutAddresses.push(entry);
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "account",
      action: "Withdrawal address added",
      description: `Saved ${coin} address (${label}) on ${network}.`,
    });
    revalidatePath("/dashboard/withdraw");
    revalidatePath("/dashboard/profile");
    return { ok: true, message: "Withdrawal address saved." };
  }
  return { ok: false, message: "Supabase mode: saved addresses live in payout_methods." };
}

export async function removePayoutAddressAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  if (isDemoMode()) {
    const db = getDb();
    db.payoutAddresses = db.payoutAddresses.filter(
      (p) => !(p.id === String(formData.get("id")) && p.userId === user.id),
    );
    revalidatePath("/dashboard/withdraw");
    revalidatePath("/dashboard/profile");
  }
}

/* ------------------------------------------------------------------ */
/* Support tickets                                                     */
/* ------------------------------------------------------------------ */

export async function createTicketAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "customer") return { ok: false, message: "Sign in to open a ticket." };
  if (user.status === "suspended") {
    return { ok: false, message: "This account is suspended. Contact support to resolve the restriction." };
  }
  if (user.status === "pending") {
    return { ok: false, message: "Verify your email address before opening a support ticket." };
  }
  const subject = String(formData.get("subject") ?? "").trim();
  const category = String(formData.get("category") ?? "General").trim();
  const priority = String(formData.get("priority") ?? "medium") as SupportTicket["priority"];
  const body = String(formData.get("message") ?? "").trim();
  const errors: Record<string, string> = {};
  if (subject.length < 5) errors.subject = "Give your ticket a short, clear subject.";
  if (body.length < 15) errors.message = "Describe the issue with a little more detail (15+ characters).";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  if (isDemoMode()) {
    const db = getDb();
    const seq = db.tickets.length + 1;
    const id = `tkt_new_${Date.now().toString(36)}`;
    const ref = `TKT-${String(2100 + seq + 10).padStart(5, "0")}`;
    const created = nowIso();
    const ticket: SupportTicket = {
      id,
      ref,
      userId: user.id,
      subject,
      category,
      priority,
      status: "open",
      createdAt: created,
      updatedAt: created,
      messages: [
        { id: `msg_${Date.now().toString(36)}`, authorType: "customer", authorName: user.fullName, body, createdAt: created },
        { id: `msg_sys_${Date.now().toString(36)}`, authorType: "system", authorName: "MineCore", body: "Ticket received. A support specialist has been assigned and will reply here.", createdAt: created },
      ],
    };
    db.tickets.unshift(ticket);
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "support",
      action: "Support ticket created",
      description: `Opened ticket ${ref}: ${subject}`,
      relatedRef: ref,
    });
    const support = db.profiles.find((p) => p.role === "support") ?? db.profiles.find((p) => p.role === "super_admin");
    if (support) {
      pushNotification({
        userId: support.id,
        audience: "admin",
        title: "New support ticket",
        body: `${user.fullName} opened ${ref}: ${subject}`,
        type: "system",
        href: `/admin/support/${id}`,
      });
    }
    revalidatePath("/dashboard/support");
    revalidatePath("/admin/support");
    redirect(`/dashboard/support/${id}`);
  }
  return { ok: false, message: "Supabase mode: ticket creation uses support_tickets RPC." };
}

export async function replyTicketAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "customer") return { ok: false, message: "Sign in to reply." };
  const ticketId = String(formData.get("ticketId") ?? "");
  const body = String(formData.get("message") ?? "").trim();
  if (body.length < 2) return { ok: false, fieldErrors: { message: "Write a reply before sending." } };
  if (isDemoMode()) {
    const ticket = getTicketForUser(ticketId, user.id);
    if (!ticket) return { ok: false, message: "Ticket not found." };
    const created = nowIso();
    ticket.messages.push({ id: `msg_${Date.now().toString(36)}`, authorType: "customer", authorName: user.fullName, body, createdAt: created });
    ticket.status = "open";
    ticket.updatedAt = created;
    logActivity({
      userId: user.id,
      actorName: user.fullName,
      actorType: "customer",
      category: "support",
      action: "Support ticket reply",
      description: `Replied to ticket ${ticket.ref}.`,
      relatedRef: ticket.ref,
    });
    revalidatePath(`/dashboard/support/${ticket.id}`);
    revalidatePath("/dashboard/support");
    revalidatePath("/admin/support");
    return { ok: true, message: "Reply sent." };
  }
  return { ok: false, message: "Supabase mode: replies are stored in ticket_messages." };
}

export async function revokeSessionAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  if (isDemoMode()) {
    const db = getDb();
    const id = String(formData.get("id"));
    const target = db.sessions.find((s) => s.id === id && s.userId === user.id);
    if (target) {
      db.sessions = db.sessions.filter((s) => s.id !== id);
      logActivity({
        userId: user.id,
        actorName: user.fullName,
        actorType: user.role === "customer" ? "customer" : "admin",
        category: "security",
        action: "Session revoked",
        description: `Revoked session on ${target.device} (${target.browser}).`,
      });
    }
    revalidatePath("/dashboard/profile");
  }
}

export async function markSingleNotificationReadAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  if (isDemoMode()) {
    const db = getDb();
    const id = String(formData.get("id"));
    const target = db.notifications.find((n) => n.id === id && (n.userId === user.id || n.userId === "all"));
    if (target) target.read = true;
    revalidatePath(user.role === "customer" ? "/dashboard/notifications" : "/admin/notifications");
    revalidatePath(user.role === "customer" ? "/dashboard" : "/admin", "layout");
  }
}

/* ------------------------------------------------------------------ */
/* Public contact                                                       */
/* ------------------------------------------------------------------ */

export async function submitContactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const rawTopic = String(formData.get("topic") ?? "general").trim();
  const message = String(formData.get("message") ?? "").trim();
  const topics: ContactTopic[] = ["general", "capacity", "payments", "onboarding", "other"];
  const topic: ContactTopic = topics.includes(rawTopic as ContactTopic) ? (rawTopic as ContactTopic) : "general";
  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  if (message.length < 10) errors.message = "Tell us a little more (10+ characters).";
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  if (isDemoMode()) {
    const db = getDb();
    const record: ContactMessage = {
      id: `msg_ct_${Date.now().toString(36)}`,
      name,
      email: email.toLowerCase(),
      topic,
      message,
      status: "new",
      createdAt: nowIso(),
    };
    db.contactMessages.unshift(record);
    revalidatePath("/admin/support");
    return {
      ok: true,
      message: "Message received. Our team replies to support@minecore.io enquiries within one business day. No account was created or modified by this form.",
    };
  }

  const supabase = supabaseAdmin();
  const { error } = await supabase.from("minecore_contact_messages").insert({ name, email, topic, message });
  if (error) {
    return {
      ok: false,
      message: "We couldn't save your message right now. Try again shortly or email support@minecore.io directly.",
    };
  }
  return {
    ok: true,
    message: "Message received. Our team replies to support@minecore.io enquiries within one business day. No account was created or modified by this form.",
  };
}
