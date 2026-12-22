"use client";

import { useActionState, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Coins,
  Info,
  Landmark,
  Network,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { SubmitButton, CopyButton } from "@/components/controls";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui";
import { createDepositAction, type FormState } from "@/lib/actions/customer";
import { COINS, DEPOSIT_COINS } from "@/lib/constants";
import type { CoinSymbol, PlatformSettings } from "@/lib/types";
import { cn, formatNumber, formatUsd } from "@/lib/utils";

export function DepositForm({ settings }: { settings: PlatformSettings }) {
  const enabledNetworks = settings.networks.filter((n) => n.enabled && DEPOSIT_COINS.includes(n.coin));
  const assets = DEPOSIT_COINS.filter((c) => enabledNetworks.some((n) => n.coin === c));
  const [method, setMethod] = useState<"crypto" | "bank">(
    settings.deposit.cryptoEnabled && assets.length > 0 ? "crypto" : "bank",
  );
  const [asset, setAsset] = useState<CoinSymbol>(
    assets.includes("USDT") ? "USDT" : (assets[0] ?? "USDT"),
  );
  const netForAsset = enabledNetworks.filter((n) => n.coin === asset);
  const [networkId, setNetworkId] = useState<string>(netForAsset[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [state, formAction] = useActionState<FormState, FormData>(createDepositAction, null);
  const fe = state?.fieldErrors ?? {};

  const network = netForAsset.find((n) => n.id === networkId) ?? netForAsset[0] ?? null;
  const price = settings.coinPrices[asset] ?? 0;
  const amountNum = Number(amount);
  const usdPreview = method === "crypto" ? (Number.isFinite(amountNum) ? amountNum * price : 0) : Number.isFinite(amountNum) ? amountNum : 0;
  const minUsd = method === "crypto" ? settings.deposit.minCryptoUsd : settings.deposit.minBankUsd;
  const meetsMin = usdPreview >= minUsd;

  const cryptoDisabled = !settings.deposit.cryptoEnabled || assets.length === 0;
  const bankDisabled = !settings.deposit.bankEnabled;

  const bankRefHint = useMemo(
    () => `${settings.bank.referencePrefix}-YOURNAME`,
    [settings.bank.referencePrefix],
  );

  function chooseAsset(next: CoinSymbol) {
    setAsset(next);
    const nextNet = enabledNetworks.find((n) => n.coin === next);
    setNetworkId(nextNet?.id ?? "");
  }

  return (
    <form action={formAction} className="space-y-5">
      {/* Method switch */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-[#f4f7fa] p-1.5" role="tablist" aria-label="Deposit method">
        <button
          type="button"
          role="tab"
          aria-selected={method === "crypto"}
          disabled={cryptoDisabled}
          onClick={() => setMethod("crypto")}
          className={cn(
            "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-[13.5px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45",
            method === "crypto"
              ? "bg-white text-navy shadow-[0_8px_20px_-14px_rgba(16,42,70,0.5)] ring-1 ring-[#e1e7ee]"
              : "text-muted-strong hover:text-ink",
          )}
        >
          <Coins className="h-4 w-4" /> Crypto deposit
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === "bank"}
          disabled={bankDisabled}
          onClick={() => setMethod("bank")}
          className={cn(
            "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-[13.5px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45",
            method === "bank"
              ? "bg-white text-navy shadow-[0_8px_20px_-14px_rgba(16,42,70,0.5)] ring-1 ring-[#e1e7ee]"
              : "text-muted-strong hover:text-ink",
          )}
        >
          <Landmark className="h-4 w-4" /> Bank transfer
        </button>
      </div>

      <input type="hidden" name="method" value={method} />

      {state && !state.ok && state.message && (
        <Alert tone="error" icon={AlertTriangle}>
          {state.message}
        </Alert>
      )}

      {method === "crypto" ? (
        <>
          <input type="hidden" name="asset" value={asset} />
          <input type="hidden" name="networkId" value={network?.id ?? ""} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Asset" htmlFor="dep-asset" required>
              <Select
                id="dep-asset"
                value={asset}
                onChange={(e) => chooseAsset(e.target.value as CoinSymbol)}
                className="font-semibold"
              >
                {assets.map((c) => (
                  <option key={c} value={c}>
                    {c} · {COINS[c].name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Network" htmlFor="dep-network" error={fe.networkId} required>
              <Select
                id="dep-network"
                value={network?.id ?? ""}
                onChange={(e) => setNetworkId(e.target.value)}
                invalid={Boolean(fe.networkId)}
              >
                {netForAsset.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {network && (
            <div className="overflow-hidden rounded-2xl border border-line bg-[#fafbfd]">
              <div className="flex items-center justify-between gap-2 border-b border-line bg-white px-4 py-2.5">
                <span className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-muted-strong">
                  <Network className="h-3.5 w-3.5 text-royal" /> {asset} deposit address · {network.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ecf8f2] px-2 py-0.5 text-[10.5px] font-semibold text-[#0f6a46] ring-1 ring-inset ring-[#b7e2cd]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#16a36a]" /> Active
                </span>
              </div>
              <div className="px-4 py-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <code className="min-w-0 flex-1 break-all rounded-xl border border-line bg-white px-3.5 py-3 font-mono text-[12.5px] leading-relaxed text-ink">
                    {network.depositAddress}
                  </code>
                  <CopyButton value={network.depositAddress} label="Copy address" copiedLabel="Copied" variant="primary" size="md" className="shrink-0" />
                </div>
                <ul className="mt-3.5 space-y-1.5 text-[12px] leading-relaxed text-muted-strong">
                  <li className="flex items-start gap-1.5">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" />
                    Send only <strong className="font-semibold text-ink">{asset}</strong> on{" "}
                    <strong className="font-semibold text-ink">{network.name}</strong>. Assets sent on another network
                    may be unrecoverable.
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" />
                    Deposits are credited after <strong className="font-semibold text-ink">{network.minConfirmations} network confirmations</strong>{" "}
                    and a review by our team. {settings.deposit.confirmationsNote}
                  </li>
                </ul>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field
              label={`Amount in ${asset}`}
              htmlFor="dep-amount"
              error={fe.amount}
              hint={
                <>
                  Minimum deposit {formatUsd(minUsd)} ({formatNumber(minUsd / (price || 1), 6)} {asset}).
                  Reference price {formatUsd(price)} / {asset}.
                </>
              }
              required
            >
              <div className="relative">
                <Input
                  id="dep-amount"
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min={0}
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  invalid={Boolean(fe.amount)}
                  className="pr-16 font-display text-[17px] font-bold num"
                  required
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-bold text-muted-strong">
                  {asset}
                </span>
              </div>
            </Field>
            <div className="rounded-xl border border-line bg-[#fafbfd] px-4 py-3 sm:min-w-[170px]">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-strong">Credited value (est.)</p>
              <p className="mt-0.5 font-display text-[19px] font-extrabold text-ink num">
                {Number.isFinite(usdPreview) && usdPreview > 0 ? formatUsd(usdPreview) : "—"}
              </p>
            </div>
          </div>

          {amount !== "" && !meetsMin && (
            <Alert tone="warning" icon={Info}>
              This deposit is below the {formatUsd(minUsd)} minimum for crypto deposits.
            </Alert>
          )}
        </>
      ) : (
        <>
          <input type="hidden" name="asset" value="USD" />
          <div className="overflow-hidden rounded-2xl border border-[#e6d8bf] bg-[#fbf7ef]">
            <div className="flex items-center gap-2 border-b border-[#ecdcbd] px-4 py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#7d5c28]">
              <Building2 className="h-3.5 w-3.5" /> Bank transfer details
            </div>
            <dl className="divide-y divide-[#ecdcbd]/70 px-4 text-[13px]">
              {[
                ["Bank", settings.bank.bankName],
                ["Account name", settings.bank.accountName],
                ["Account number", settings.bank.accountNumber],
                ["Reference to include", bankRefHint],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <dt className="text-[12px] font-medium text-[#7a6338]">{k}</dt>
                  <dd className="flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-ink">
                    {v}
                    <CopyButton value={v} label="Copy" copiedLabel="Copied" size="sm" variant="ghost" iconOnly className="!h-8 !min-h-8 !w-8 !px-0" />
                  </dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-[#ecdcbd] px-4 py-3 text-[12.5px] leading-relaxed text-[#7a6338]">
              {settings.bank.instructions}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field
              label="Transfer amount (USD)"
              htmlFor="dep-bank-amount"
              error={fe.amount}
              hint={`Minimum bank deposit ${formatUsd(minUsd)}. Bank transfers are credited after our finance team reconciles the transfer.`}
              required
            >
              <div className="relative">
                <Input
                  id="dep-bank-amount"
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min={0}
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  invalid={Boolean(fe.amount)}
                  className="pr-12 font-display text-[17px] font-bold num"
                  required
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-bold text-muted-strong">
                  USD
                </span>
              </div>
            </Field>
            <div className="rounded-xl border border-line bg-[#fafbfd] px-4 py-3 sm:min-w-[170px]">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-strong">Amount</p>
              <p className="mt-0.5 font-display text-[19px] font-extrabold text-ink num">
                {Number.isFinite(usdPreview) && usdPreview > 0 ? formatUsd(usdPreview) : "—"}
              </p>
            </div>
          </div>

          {amount !== "" && !meetsMin && (
            <Alert tone="warning" icon={Info}>
              This deposit is below the {formatUsd(minUsd)} minimum for bank transfers.
            </Alert>
          )}

          <Field
            label="Transfer reference / depositor name"
            htmlFor="dep-proof"
            hint="Optional. Add the bank transfer reference or the name on the sending account so we can match your payment faster."
          >
            <Textarea
              id="dep-proof"
              name="proofName"
              rows={2}
              className="!min-h-[76px]"
              placeholder={`e.g. ${settings.bank.referencePrefix}-A1B2C3 · sent from Amara Johnson`}
            />
          </Field>
        </>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-[#fafbfd] px-4 py-3 text-[12.5px] text-muted-strong">
        <Wallet className="h-4 w-4 shrink-0 text-royal" />
        Submitted deposits appear as <strong className="font-semibold text-ink">Pending</strong> until confirmed by our
        finance team. You can track every request in your wallet and transaction history.
      </div>

      <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Submitting deposit…">
        <Send className="h-4 w-4" />
        {method === "crypto" ? "I have sent the transfer" : "Submit bank deposit request"} <ArrowRight className="h-4 w-4" />
      </SubmitButton>

      <p className="text-center text-[11.5px] leading-relaxed text-muted-strong">
        Deposit requests are reviewed before funds are credited. Never send funds to an address or account not shown
        in your dashboard.
      </p>
    </form>
  );
}
