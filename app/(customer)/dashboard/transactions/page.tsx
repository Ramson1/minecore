import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Filter, ReceiptText, RotateCcw } from "lucide-react";

import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
  buttonClasses,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { COINS, TX_STATUSES, TX_TYPES, TX_TYPE_LABEL } from "@/lib/constants";
import { listTransactionsByUser } from "@/lib/repo";
import type { Transaction } from "@/lib/types";
import { formatCoin, formatDateTime, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Every deposit, withdrawal, rental, reward and adjustment in your MineCore ledger.",
};

type SP = Promise<{ type?: string; status?: string; coin?: string }>;

function isOutflow(t: Transaction) {
  return t.type === "withdrawal" || t.type === "rental" || t.type === "fee" || (t.type === "adjustment" && t.amount < 0);
}

function fmtAmount(t: Transaction) {
  const abs = Math.abs(t.amount);
  return t.coin === "USD" ? formatUsd(abs) : formatCoin(abs, t.coin);
}

export const instant = false;

export default async function TransactionsPage({ searchParams }: { searchParams: SP }) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const type = TX_TYPES.includes(sp.type as (typeof TX_TYPES)[number]) ? (sp.type as string) : "";
  const status = TX_STATUSES.includes(sp.status as (typeof TX_STATUSES)[number]) ? (sp.status as string) : "";
  const coin = sp.coin && sp.coin in COINS ? sp.coin : "";

  const all = listTransactionsByUser(user.id);
  const rows = all.filter((t) => {
    if (type && t.type !== type) return false;
    if (status && t.status !== status) return false;
    if (coin && t.coin !== coin) return false;
    return true;
  });
  const hasFilters = Boolean(type || status || coin);

  const completed = all.filter((t) => t.status === "completed");
  const inUsd = completed.filter((t) => !isOutflow(t)).reduce((s, t) => s + t.usdValue, 0);
  const outUsd = completed.filter((t) => isOutflow(t)).reduce((s, t) => s + t.usdValue, 0);
  const pendingCount = all.filter((t) => t.status === "pending" || t.status === "processing").length;
  const coinsPresent = Array.from(new Set(all.map((t) => t.coin)));

  return (
    <div>
      <PageHeader
        eyebrow="Ledger"
        title="Transactions"
        description="A complete record of money movement in your account — deposits, withdrawals, rental payments, mining rewards, refunds and fee adjustments."
        actions={
          <ButtonLink href="/dashboard/wallet" variant="outline">
            <CircleDollarSign className="h-4 w-4" /> Open wallet
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Completed inflows" value={formatUsd(inUsd)} hint="Deposits, rewards, refunds & credits" icon={ArrowDownLeft} tone="success" />
        <StatCard label="Completed outflows" value={formatUsd(outUsd)} hint="Withdrawals, rentals, fees & debits" icon={ArrowUpRight} tone="default" />
        <StatCard label="In review" value={pendingCount} hint="Pending or processing transactions" icon={ReceiptText} tone="warning" />
        <StatCard label="Transactions" value={all.length} hint={`${rows.length} shown after filters`} icon={Filter} tone="gold" />
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Transaction history"
          description="Filter by type, status or asset. Filters are saved in the page URL so you can bookmark a view."
          icon={ReceiptText}
          action={hasFilters ? <Badge tone="gold">{rows.length} matching</Badge> : <Badge tone="neutral">{all.length} total</Badge>}
        />

        <form method="get" className="grid gap-3 border-t border-line bg-[#fafbfd] px-5 py-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <label className="block">
            <span className="field-label">Type</span>
            <Select name="type" defaultValue={type} aria-label="Filter by transaction type">
              <option value="">All types</option>
              {TX_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TX_TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className="field-label">Status</span>
            <Select name="status" defaultValue={status} aria-label="Filter by status">
              <option value="">All statuses</option>
              {TX_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className="field-label">Asset</span>
            <Select name="coin" defaultValue={coin} aria-label="Filter by asset">
              <option value="">All assets</option>
              {coinsPresent.map((c) => (
                <option key={c} value={c}>
                  {c} · {COINS[c].name}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="md" className="flex-1 sm:flex-none">
              <Filter className="h-4 w-4" /> Apply
            </Button>
            {hasFilters && (
              <ButtonLink href="/dashboard/transactions" variant="outline" size="icon" aria-label="Reset filters">
                <RotateCcw className="h-4 w-4" />
              </ButtonLink>
            )}
          </div>
        </form>

        {rows.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={hasFilters ? "No transactions match these filters" : "No transactions yet"}
            description={
              hasFilters
                ? "Try widening or resetting the filters to see more of your ledger."
                : "Deposits, rentals, mining rewards and withdrawals will appear here as they happen."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/transactions" className={buttonClasses("outline", "sm")}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset filters
                </Link>
              ) : (
                <ButtonLink href="/dashboard/deposit" variant="primary" size="sm">
                  Make a deposit
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto border-t border-line md:block">
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Reference</th>
                    <th className="px-4 py-2.5 font-semibold">Type</th>
                    <th className="px-4 py-2.5 font-semibold">Description</th>
                    <th className="px-4 py-2.5 font-semibold">Asset</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                    <th className="px-4 py-2.5 text-right font-semibold">USD value</th>
                    <th className="px-4 py-2.5 font-semibold">Date</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((t) => {
                    const out = isOutflow(t);
                    return (
                      <tr key={t.id}>
                        <td className="px-5 py-3 font-mono text-[11.5px] text-muted-strong">{t.ref}</td>
                        <td className="px-4 py-3">
                          <Badge tone={out ? "neutral" : t.type === "mining_reward" ? "success" : "info"}>
                            {TX_TYPE_LABEL[t.type]}
                          </Badge>
                        </td>
                        <td className="max-w-[280px] px-4 py-3">
                          <p className="truncate font-medium text-ink">{t.description}</p>
                          {t.relatedRef && <p className="mt-0.5 font-mono text-[10.5px] text-muted-strong">Linked: {t.relatedRef}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: COINS[t.coin].color }}
                              aria-hidden="true"
                            />
                            {t.coin}
                          </span>
                        </td>
                        <td className={`px-4 py-3 text-right font-bold num ${out ? "text-[#9c2b2b]" : "text-[#0f7a50]"}`}>
                          {out ? "−" : "+"}
                          {fmtAmount(t)}
                        </td>
                        <td className="px-4 py-3 text-right text-muted-strong num">{formatUsd(t.usdValue)}</td>
                        <td className="px-4 py-3 text-[12px] text-muted-strong num">{formatDateTime(t.createdAt)}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={t.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line border-t border-line md:hidden">
              {rows.map((t) => {
                const out = isOutflow(t);
                return (
                  <li key={t.id} className="px-4 py-3.5">
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          out ? "bg-[#f4f7fa] text-muted-strong" : "bg-[#ecf8f2] text-[#0f7a50]"
                        }`}
                      >
                        {out ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-ink">{TX_TYPE_LABEL[t.type]}</p>
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted-strong">{t.description}</p>
                        <p className="mt-1 font-mono text-[10.5px] text-muted-strong">
                          {t.ref} · {formatDateTime(t.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`text-[13px] font-bold num ${out ? "text-[#9c2b2b]" : "text-[#0f7a50]"}`}>
                          {out ? "−" : "+"}
                          {fmtAmount(t)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-strong num">{formatUsd(t.usdValue)}</p>
                        <div className="mt-1 flex justify-end">
                          <StatusBadge status={t.status} />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <p className="border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted-strong">
          USD values are calculated at the reference coin price at the time each entry was recorded. Pending entries
          update automatically as our team reviews them.
        </p>
      </Card>

      <p className="mt-5 text-[12px] leading-relaxed text-muted-strong">
        Looking for a specific payout? Check{" "}
        <Link href="/dashboard/withdraw" className="font-semibold text-royal underline underline-offset-2">
          Withdrawals
        </Link>{" "}
        for payout references and status notes, or{" "}
        <Link href="/dashboard/deposit" className="font-semibold text-royal underline underline-offset-2">
          Deposits
        </Link>{" "}
        for confirmation counts.
      </p>
    </div>
  );
}
