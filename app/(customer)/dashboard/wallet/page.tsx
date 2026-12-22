import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Coins,
  Lock,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  RiskNote,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { COINS, TX_TYPE_LABEL } from "@/lib/constants";
import { listTransactionsByUser, walletSummary } from "@/lib/repo";
import { formatCoin, formatDate, formatDateTime, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Wallet",
  description: "Your MineCore cash and crypto balances, deposits and withdrawals.",
};

export default async function WalletPage() {
  const user = await requireCustomer();
  const wallet = walletSummary(user.id);
  const transactions = listTransactionsByUser(user.id);
  const walletTx = transactions
    .filter((t) => ["deposit", "withdrawal", "mining_reward", "refund", "adjustment", "fee"].includes(t.type))
    .slice(0, 8);
  const usd = wallet.assets.find((a) => a.coin === "USD");
  const cryptoAssets = wallet.assets.filter((a) => a.coin !== "USD");
  const assetCount = wallet.assets.filter((a) => a.available > 0 || a.locked > 0).length;

  return (
    <div>
      <PageHeader
        eyebrow="Wallet"
        title="Balances & funds"
        description="Your cash balance funds rentals and bank withdrawals. Crypto balances hold credited mining output and can be withdrawn to a supported network."
        actions={
          <>
            <ButtonLink href="/dashboard/deposit" variant="outline">
              <Plus className="h-4 w-4" /> Deposit
            </ButtonLink>
            <ButtonLink href="/dashboard/withdraw" variant="gold">
              <ArrowUpRight className="h-4 w-4" /> Withdraw
            </ButtonLink>
          </>
        }
      />

      {user.status === "suspended" && (
        <Alert tone="error" className="mb-5">
          Your account is suspended. Deposits, rentals and withdrawals are unavailable until support restores access.
        </Alert>
      )}

      {/* Dark hero */}
      <div className="on-dark relative mb-5 overflow-hidden rounded-[24px] bg-liquid-dark p-5 shadow-[0_28px_70px_-40px_rgba(5,15,28,0.8)] sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-line-grid opacity-40" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne">Total portfolio value</p>
            <p className="mt-2 font-display text-[36px] font-extrabold leading-none tracking-[-0.03em] text-white num sm:text-[46px]">
              {formatUsd(wallet.totalUsd)}
            </p>
            <p className="mt-2.5 max-w-lg text-[12.5px] leading-relaxed text-white/60">
              Valued at reference coin prices set by MineCore. Crypto prices are volatile and reference values may not
              reflect the price at which an asset can be sold.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-[340px]">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">Available</p>
              <p className="mt-1 font-display text-[20px] font-extrabold text-white num">{formatUsd(wallet.availableUsd)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">Reserved</p>
              <p className="mt-1 font-display text-[20px] font-extrabold text-white num">{formatUsd(wallet.lockedUsd)}</p>
            </div>
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <ButtonLink href="/dashboard/deposit" variant="gold" size="md">
            <Plus className="h-4 w-4" /> Deposit funds
          </ButtonLink>
          <ButtonLink href="/dashboard/withdraw" variant="dark" size="md">
            <ArrowUpRight className="h-4 w-4" /> Withdraw
          </ButtonLink>
          <ButtonLink href="/dashboard/transactions" variant="dark" size="md">
            <Coins className="h-4 w-4" /> Transaction history
          </ButtonLink>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cash available"
          value={formatUsd(usd?.available ?? 0)}
          hint="Usable for rentals & bank withdrawals"
          icon={Wallet}
          tone="gold"
          href="/dashboard/machines"
        />
        <StatCard
          label="Reserved for contracts"
          value={formatUsd(usd?.locked ?? 0)}
          hint="Released as active contracts run"
          icon={Lock}
          tone="info"
          href="/dashboard/contracts"
        />
        <StatCard
          label="Crypto holdings · ref. value"
          value={formatUsd(wallet.assets.filter((a) => a.coin !== "USD").reduce((s, a) => s + a.totalUsd, 0))}
          hint={`${cryptoAssets.filter((a) => a.totalUsd > 0).length} assets with a balance`}
          icon={Coins}
          tone="default"
          href="/dashboard/performance"
        />
        <StatCard
          label="Assets held"
          value={assetCount}
          hint={assetCount > 0 ? "Across cash and crypto" : "Fund your wallet to get started"}
          icon={ShieldCheck}
          tone="success"
        />
      </div>

      <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[1.55fr_1fr] lg:items-start">
        <Card>
          <CardHeader
            title="Asset balances"
            description="Available funds can be used or withdrawn; reserved funds are committed to active contracts."
            icon={Coins}
            action={
              <Badge tone="neutral">{wallet.assets.length} assets</Badge>
            }
          />
          {wallet.assets.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="Your wallet is empty"
              description="Submit a crypto or bank deposit to fund your account and start renting mining capacity."
              action={
                <ButtonLink href="/dashboard/deposit" variant="primary" size="sm">
                  <Plus className="h-4 w-4" /> Make a deposit
                </ButtonLink>
              }
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto border-t border-line sm:block">
                <table className="w-full min-w-[600px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-2.5 font-semibold">Asset</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Available</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Reserved</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Reference price</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Value (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {wallet.assets.map((a) => {
                      const meta = COINS[a.coin];
                      return (
                        <tr key={a.coin}>
                          <td className="px-5 py-3">
                            <span className="flex items-center gap-2.5">
                              <span
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[12px] font-bold text-white"
                                style={{ backgroundColor: meta.color }}
                                aria-hidden="true"
                              >
                                {meta.glyph}
                              </span>
                              <span>
                                <span className="block font-semibold text-ink">{meta.symbol}</span>
                                <span className="block text-[11.5px] text-muted-strong">{meta.name}</span>
                              </span>
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-ink num">
                            {formatCoin(a.available, a.coin)}
                          </td>
                          <td className="px-4 py-3 text-right text-muted-strong num">
                            {a.locked > 0 ? formatCoin(a.locked, a.coin) : "—"}
                          </td>
                          <td className="px-4 py-3 text-right text-muted-strong num">
                            {a.coin === "USD" ? "$1.00" : formatUsd(a.price)}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-ink num">{formatUsd(a.totalUsd)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-line border-t border-line sm:hidden">
                {wallet.assets.map((a) => {
                  const meta = COINS[a.coin];
                  return (
                    <li key={a.coin} className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-[12px] font-bold text-white"
                            style={{ backgroundColor: meta.color }}
                            aria-hidden="true"
                          >
                            {meta.glyph}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold text-ink">{meta.symbol}</span>
                            <span className="block text-[11.5px] text-muted-strong">{meta.name}</span>
                          </span>
                        </span>
                        <span className="min-w-0 shrink-0 text-right">
                          <span className="block text-[13px] font-bold text-ink num">{formatUsd(a.totalUsd)}</span>
                          <span className="block text-[11px] text-muted-strong num">
                            {formatCoin(a.available, a.coin)} avail.
                          </span>
                        </span>
                      </div>
                      {a.locked > 0 && (
                        <p className="mt-1.5 text-[11.5px] text-muted-strong num">
                          Reserved: {formatCoin(a.locked, a.coin)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <div className="border-t border-line px-5 py-3.5 text-[11.5px] leading-relaxed text-muted-strong">
            Withdrawals require identity verification and are reviewed by our finance team. Minimum withdrawal and fees
            are shown on the withdrawal screen.
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Recent wallet activity"
              description="Latest deposits, withdrawals, rewards and adjustments."
              icon={ArrowDownToLine}
              action={
                <Link href="/dashboard/transactions" className="text-[12.5px] font-semibold text-royal hover:text-navy">
                  View all
                </Link>
              }
            />
            {walletTx.length === 0 ? (
              <EmptyState
                icon={Coins}
                title="No wallet activity yet"
                description="Deposits, withdrawals and mining rewards will appear here."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {walletTx.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-[12.5px] font-semibold text-ink">{t.description}</p>
                      <p className="mt-0.5 text-[11px] text-muted-strong">
                        {TX_TYPE_LABEL[t.type]} · {formatDateTime(t.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[12.5px] font-bold text-ink num">
                        {t.type === "withdrawal" || t.type === "rental" || t.type === "fee" || (t.type === "adjustment" && t.amount < 0)
                          ? "−"
                          : "+"}
                        {t.coin === "USD" ? formatUsd(Math.abs(t.amount)) : formatCoin(Math.abs(t.amount), t.coin)}
                      </p>
                      <div className="mt-1 flex justify-end">
                        <StatusBadge status={t.status} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-[15.5px] font-bold text-ink">About your balances</h2>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-muted-strong">
              <li>• <strong className="font-semibold text-ink">Reserved</strong> funds cover active contract rentals and are released as the contract runs.</li>
              <li>• Crypto deposit credits confirm after the network confirmations shown on the deposit screen.</li>
              <li>• Reference coin prices are updated by platform administrators and used for valuation only.</li>
              <li>• Wallet values update as of {formatDate(new Date())}; crypto values may change at any time.</li>
            </ul>
          </Card>
        </div>
      </div>

      <RiskNote className="mt-5">
        Crypto asset values are volatile. Reference prices shown in your wallet are set by the platform for accounting
        and do not guarantee the price you could receive elsewhere. Mining output credited to your wallet is variable
        and not guaranteed. Read the{" "}
        <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
          Mining Risk Disclosure
        </Link>{" "}
        and{" "}
        <Link href="/legal/terms" className="font-semibold underline underline-offset-2">
          Terms of Service
        </Link>
        .
      </RiskNote>
    </div>
  );
}
