"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Banknote,
  Coins,
  Info,
  KeyRound,
  Landmark,
  Send,
  ShieldAlert,
} from "lucide-react";

import { SubmitButton } from "@/components/controls";
import { Alert, ButtonLink, Field, Input, Select, buttonClasses } from "@/components/ui";
import { createWithdrawalAction, type FormState } from "@/lib/actions/customer";
import type { BankAccount, CoinSymbol, PayoutAddress, PlatformSettings } from "@/lib/types";
import { cn, formatNumber, formatUsd } from "@/lib/utils";

export interface WithdrawBalance {
  coin: CoinSymbol;
  available: number;
  locked: number;
  price: number;
  availableUsd: number;
}

export function WithdrawForm({
  settings,
  balances,
  bankAccounts,
  payoutAddresses,
  kycVerified,
  demo,
}: {
  settings: PlatformSettings;
  balances: WithdrawBalance[];
  bankAccounts: BankAccount[];
  payoutAddresses: PayoutAddress[];
  kycVerified: boolean;
  demo: boolean;
}) {
  const cryptoBalances = balances.filter(
    (b) => b.coin !== "USD" && settings.networks.some((n) => n.enabled && n.coin === b.coin),
  );
  const usdBalance = balances.find((b) => b.coin === "USD") ?? { coin: "USD" as CoinSymbol, available: 0, locked: 0, price: 1, availableUsd: 0 };
  const defaultCrypto = cryptoBalances.find((b) => b.available > 0) ?? cryptoBalances[0] ?? null;

  const [method, setMethod] = useState<"crypto" | "bank">(bankAccounts.length > 0 && usdBalance.available > 0 ? "bank" : "crypto");
  const [asset, setAsset] = useState<CoinSymbol>(defaultCrypto?.coin ?? "BTC");
  const [networkId, setNetworkId] = useState<string>(
    settings.networks.find((n) => n.enabled && n.coin === (defaultCrypto?.coin ?? "BTC"))?.id ?? "",
  );
  const [address, setAddress] = useState("");
  const [bankId, setBankId] = useState(bankAccounts[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState("");
  const [state, formAction] = useActionState<FormState, FormData>(createWithdrawalAction, null);
  const fe = state?.fieldErrors ?? {};

  const selectedBalance = cryptoBalances.find((b) => b.coin === asset) ?? balances.find((b) => b.coin === asset);
  const networks = settings.networks.filter((n) => n.enabled && n.coin === asset);
  const network = networks.find((n) => n.id === networkId) ?? networks[0] ?? null;
  const savedAddresses = payoutAddresses.filter((p) => p.coin === asset);

  const amountNum = Number(amount);
  const cryptoFeePct = settings.withdraw.cryptoFeePct;
  const bankFeeFlat = settings.withdraw.bankFeeFlat;
  const selectedPrice = selectedBalance?.price ?? settings.coinPrices[asset] ?? 0;
  const selectedAvailable = selectedBalance?.available ?? 0;
  const usdAvailable = usdBalance.available;
  const quote = (() => {
    const amt = Number.isFinite(amountNum) ? amountNum : 0;
    if (method === "crypto") {
      const fee = Math.round(Math.max(amt * (cryptoFeePct / 100), 0.0001) * 1e6) / 1e6;
      return { amt, fee, net: Math.max(0, amt - fee), usd: amt * selectedPrice, price: selectedPrice, available: selectedAvailable, symbol: asset };
    }
    const fee = bankFeeFlat;
    return { amt, fee, net: Math.max(0, amt - fee), usd: amt, price: 1, available: usdAvailable, symbol: "USD" };
  })();

  if (!kycVerified) {
    return (
      <div className="rounded-2xl border border-[#f0d7a8] bg-[#fdf6e9] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f6e3bf] text-[#8a5d12]">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-[17px] font-bold text-[#5c3f0a]">Identity verification required</h3>
            <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-[#7a5410]">
              To protect your funds, withdrawals are available once your identity verification (KYC) is approved.
              Submitted withdrawals are reviewed by our finance team before payout.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink href="/dashboard/support" variant="outline" size="md">
                Contact support
              </ButtonLink>
              <ButtonLink href="/dashboard/profile" variant="ghost" size="md">
                View account status
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function chooseAsset(next: CoinSymbol) {
    setAsset(next);
    const net = settings.networks.find((n) => n.enabled && n.coin === next);
    setNetworkId(net?.id ?? "");
  }

  const exceeds = quote.amt > quote.available + 1e-9;
  const belowMin = quote.amt > 0 && quote.usd < settings.withdraw.minUsd;
  const feeEats = quote.amt > 0 && quote.amt - quote.fee <= 0;

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-[#f4f7fa] p-1.5">
        <button
          type="button"
          onClick={() => setMethod("crypto")}
          aria-pressed={method === "crypto"}
          disabled={cryptoBalances.length === 0}
          className={cn(
            "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-[13.5px] font-semibold transition-all disabled:opacity-45",
            method === "crypto"
              ? "bg-white text-navy shadow-[0_8px_20px_-14px_rgba(16,42,70,0.5)] ring-1 ring-[#e1e7ee]"
              : "text-muted-strong hover:text-ink",
          )}
        >
          <Coins className="h-4 w-4" /> Crypto wallet
        </button>
        <button
          type="button"
          onClick={() => setMethod("bank")}
          aria-pressed={method === "bank"}
          disabled={bankAccounts.length === 0}
          className={cn(
            "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-[13.5px] font-semibold transition-all disabled:opacity-45",
            method === "bank"
              ? "bg-white text-navy shadow-[0_8px_20px_-14px_rgba(16,42,70,0.5)] ring-1 ring-[#e1e7ee]"
              : "text-muted-strong hover:text-ink",
          )}
        >
          <Landmark className="h-4 w-4" /> Bank account
        </button>
      </div>

      <input type="hidden" name="method" value={method} />
      <input type="hidden" name="asset" value={method === "crypto" ? asset : "USD"} />
      {method === "crypto" && <input type="hidden" name="networkId" value={network?.id ?? ""} />}
      {method === "bank" && <input type="hidden" name="bankAccountId" value={bankId} />}

      {state && !state.ok && state.message && (
        <Alert tone="error" icon={AlertTriangle}>
          {state.message}
        </Alert>
      )}

      {method === "crypto" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Asset" htmlFor="wd-asset" required>
              <Select id="wd-asset" value={asset} onChange={(e) => chooseAsset(e.target.value as CoinSymbol)} className="font-semibold">
                {cryptoBalances.map((b) => (
                  <option key={b.coin} value={b.coin}>
                    {b.coin} · available {formatNumber(b.available, 6)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Network" htmlFor="wd-network" error={fe.networkId} required>
              <Select id="wd-network" value={network?.id ?? ""} onChange={(e) => setNetworkId(e.target.value)} invalid={Boolean(fe.networkId)}>
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-[#fafbfd] px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Available to withdraw</p>
              <p className="mt-0.5 font-display text-[18px] font-extrabold text-ink num">
                {formatNumber(quote.available, 8)} {asset}
                <span className="ml-1.5 font-sans text-[12px] font-medium text-muted-strong">≈ {formatUsd(quote.available * quote.price)}</span>
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted-strong ring-1 ring-inset ring-line">
              {network?.name ?? "Select a network"}
            </span>
          </div>

          <Field label="Destination wallet address" htmlFor="wd-address" error={fe.address} required>
            <Input
              id="wd-address"
              name="address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={`Paste your ${asset} wallet address`}
              autoComplete="off"
              spellCheck={false}
              invalid={Boolean(fe.address)}
              className="font-mono text-[13px]"
              required
            />
          </Field>

          {savedAddresses.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11.5px] font-semibold text-muted-strong">Saved {asset} addresses:</span>
              {savedAddresses.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setAddress(p.address);
                    const net = settings.networks.find((n) => n.enabled && n.coin === p.coin && n.name === p.network);
                    if (net) setNetworkId(net.id);
                  }}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-[11.5px] font-semibold text-[#334155] transition-colors hover:border-royal/50 hover:text-royal"
                >
                  {p.label}
                  <span className="font-mono font-normal text-muted-strong">…{p.address.slice(-4)}</span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-[#fafbfd] px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Available cash balance</p>
              <p className="mt-0.5 font-display text-[18px] font-extrabold text-ink num">{formatUsd(usdBalance.available)}</p>
            </div>
            <Link href="/dashboard/profile#payment-methods" className="text-[12.5px] font-semibold text-royal hover:text-navy">
              Manage bank accounts
            </Link>
          </div>

          <Field label="Bank account" htmlFor="wd-bank" error={fe.bankAccountId} required>
            <Select id="wd-bank" value={bankId} onChange={(e) => setBankId(e.target.value)} invalid={Boolean(fe.bankAccountId)}>
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} · {b.accountName} · •••• {b.accountNumber.slice(-4)}
                </option>
              ))}
            </Select>
          </Field>
        </>
      )}

      {/* Amount */}
      <Field
        label={method === "crypto" ? `Amount in ${asset}` : "Amount in USD"}
        htmlFor="wd-amount"
        error={fe.amount}
        hint={
          <>
            Minimum withdrawal {formatUsd(settings.withdraw.minUsd)} · daily limit {formatUsd(settings.withdraw.maxUsdDaily)} ·
            typical review within {settings.withdraw.processingHours} hours after approval.
          </>
        }
        required
      >
        <div className="flex items-stretch gap-2">
          <div className="relative flex-1">
            <Input
              id="wd-amount"
              name="amount"
              type="number"
              inputMode="decimal"
              step="any"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              invalid={Boolean(fe.amount)}
              className="pr-16 font-display text-[17px] font-bold num"
              required
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-bold text-muted-strong">
              {method === "crypto" ? asset : "USD"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAmount(String(method === "crypto" ? quote.available : Math.min(usdBalance.available, settings.withdraw.maxUsdDaily)))}
            className={buttonClasses("outline", "md", "shrink-0")}
          >
            Max
          </button>
        </div>
      </Field>

      {/* Fee preview */}
      <div className="overflow-hidden rounded-2xl border border-line bg-[#fafbfd]">
        <dl className="space-y-2.5 px-4 py-4 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-strong">Withdrawal amount</dt>
            <dd className="font-semibold text-ink num">
              {quote.amt > 0 ? `${formatNumber(quote.amt, 8)} ${quote.symbol}` : "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-strong">
              {method === "crypto" ? `Network / processing fee (${settings.withdraw.cryptoFeePct}%)` : "Bank processing fee"}
            </dt>
            <dd className="font-semibold text-ink num">{quote.amt > 0 ? `− ${formatNumber(quote.fee, 8)} ${quote.symbol}` : "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5">
            <dt className="font-display text-[14.5px] font-bold text-ink">You receive</dt>
            <dd className="text-right">
              <span className="block font-display text-[18px] font-extrabold text-ink num">
                {quote.amt > 0 ? `${formatNumber(quote.net, 8)} ${quote.symbol}` : "—"}
              </span>
              <span className="text-[11.5px] text-muted-strong num">{quote.amt > 0 ? `≈ ${formatUsd(method === "crypto" ? quote.net * quote.price : quote.net)}` : ""}</span>
            </dd>
          </div>
        </dl>
      </div>

      {(exceeds || belowMin || feeEats) && amount !== "" && (
        <Alert tone="warning" icon={Info}>
          {exceeds
            ? `Amount exceeds your available ${quote.symbol} balance of ${formatNumber(quote.available, 8)}.`
            : feeEats
              ? "Amount must be greater than the network or processing fee."
              : `Minimum withdrawal is ${formatUsd(settings.withdraw.minUsd)}.`}
        </Alert>
      )}

      {settings.withdraw.require2fa && (
        <Field
          label="Security code (2FA)"
          htmlFor="wd-code"
          error={fe.code}
          hint={demo ? "Demo mode: enter 123456 to authorize this withdrawal request." : "Enter the 6-digit code from your authenticator email."}
          required
        >
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
            <Input
              id="wd-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              invalid={Boolean(fe.code)}
              className="!pl-10 font-mono text-[14px] tracking-[0.35em]"
              required
            />
          </div>
        </Field>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-[#fafbfd] px-4 py-3 text-[12.5px] leading-relaxed text-muted-strong">
        {method === "crypto" ? (
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-royal" />
        ) : (
          <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-royal" />
        )}
        <span>
          Requested funds are held from your available balance until the withdrawal is paid or rejected. If rejected,
          the full amount is returned to your available balance. Double-check the{" "}
          {method === "crypto" ? "address and network" : "bank details"} — crypto transfers cannot be reversed.
        </span>
      </div>

      <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Submitting request…">
        <Send className="h-4 w-4" /> Request withdrawal <ArrowRight className="h-4 w-4" />
      </SubmitButton>

      {method === "crypto" && !network && (
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#b13232]">
          <AlertTriangle className="h-3.5 w-3.5" /> No enabled network is available for {asset}. Choose another asset.
        </p>
      )}
    </form>
  );
}
