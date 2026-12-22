import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  CircleDollarSign,
  Lock,
  Package,
  ShieldCheck,
  TrendingUp,
  UserRound,
} from "lucide-react";

import { ContractStatusForm } from "@/components/forms/admin-forms";
import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Progress,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import { TX_TYPE_LABEL, statusLabel } from "@/lib/constants";
import { getDb } from "@/lib/demo/store";
import { contractProgress, getAdminBook, miningSeries } from "@/lib/repo";
import { cn, daysLeft, formatCoin, formatDate, formatDateTime, formatNumber, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contract detail",
  description: "Inspect a MineCore rental contract, its term progress, output records and lifecycle controls.",
};

export default async function AdminContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("contracts.view");
  const { id } = await params;
  const book = getAdminBook(admin);
  const contract = book.contracts.find((c) => c.id === id);
  if (!contract) notFound();

  const db = getDb();
  const c = contract;
  const customer = db.profiles.find((p) => p.id === c.userId);
  const machine = db.machines.find((m) => m.id === c.machineId);
  const records = db.mining.filter((m) => m.contractId === c.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const relatedTx = db.transactions
    .filter((t) => t.userId === c.userId && (t.relatedRef === c.code || t.type === "rental"))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 8);
  const series = miningSeries(records, 30);
  const pct = Math.round(contractProgress(c));
  const left = daysLeft(c.endDate);
  const manage = can(admin, "contracts.manage");
  const editable = c.status === "active" || c.status === "pending" || c.status === "suspended";
  const dailyEst = c.pricePerUnitDay > 0 ? (c.totalCost / c.durationDays) : 0;

  return (
    <div>
      <Link
        href="/admin/contracts"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All contracts
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12.5px] font-bold text-[#8b683e]">{c.code}</span>
            <StatusBadge status={c.status} />
            <Badge tone="gold">{c.coin}</Badge>
            <Badge tone="neutral">{c.payoutFrequency}</Badge>
          </div>
          <h1 className="mt-2 font-display text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[28px]">
            {c.machineName}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-strong num">
            Rented by{" "}
            <Link href={`/admin/customers/${c.userId}`} className="font-semibold text-royal hover:text-navy">
              {customer?.fullName ?? "Customer"}
            </Link>{" "}
            · {formatNumber(c.capacity, 2)} {c.capacityUnit} for {c.durationDays} days
          </p>
        </div>
        {machine && (
          <Link
            href={`/admin/machines/${machine.id}`}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 self-start rounded-xl border border-line bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-royal hover:text-royal"
          >
            <Package className="h-3.5 w-3.5" /> Machine listing <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total contract cost" value={formatUsd(c.totalCost)} hint={`≈ ${formatUsd(dailyEst)} per day amortised`} icon={CircleDollarSign} tone="gold" />
        <StatCard
          label="Accumulated output (est.)"
          value={formatUsd(c.accumulatedUsd)}
          hint={`${formatCoin(c.accumulatedCoin, c.coin)} · illustrative, not guaranteed`}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="Reserved balance remaining"
          value={formatUsd(c.lockedRemaining)}
          hint="Held in customer's USD locked balance"
          icon={Lock}
          tone="info"
        />
        <StatCard
          label={c.status === "active" ? "Term progress" : "Status"}
          value={c.status === "active" ? `${left} days left` : statusLabel(c.status)}
          hint={`${formatDate(c.startDate)} → ${formatDate(c.endDate)}`}
          icon={CalendarClock}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Contract terms" description="Locked pricing and capacity for this contract." icon={Package} />
            <dl className="grid gap-x-6 gap-y-3 border-t border-line px-5 py-4 text-[12.5px] sm:grid-cols-2 sm:px-6">
              {[
                ["Capacity", `${formatNumber(c.capacity, 2)} ${c.capacityUnit}`],
                ["Price per unit / day", formatUsd(c.pricePerUnitDay)],
                ["Duration", `${c.durationDays} days`],
                ["Service fee", formatUsd(c.serviceFee)],
                ["Payout coin", c.coin],
                ["Payout frequency", c.payoutFrequency],
                ["Start date", formatDate(c.startDate)],
                ["End date", formatDate(c.endDate)],
                ["Created", formatDateTime(c.createdAt)],
                ["Contract ID", c.id],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 border-b border-dashed border-line pb-2 last:border-0">
                  <dt className="text-muted-strong">{k}</dt>
                  <dd className="truncate text-right font-semibold text-ink num">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Term progress"
              description={
                c.status === "completed"
                  ? "This contract has completed its full term."
                  : c.status === "cancelled"
                    ? "This contract was cancelled and unearned reserved funds were released."
                    : c.status === "suspended"
                      ? "This contract is suspended pending review; term tracking is paused from the customer's perspective."
                      : c.status === "pending"
                        ? "This contract is pending activation."
                        : `${left} day${left === 1 ? "" : "s"} remaining of ${c.durationDays}.`
              }
              icon={Activity}
            />
            <div className="border-t border-line px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-muted-strong num">
                  {formatDate(c.startDate)} → {formatDate(c.endDate)}
                </span>
                <span className="font-display text-[18px] font-extrabold text-ink num">{pct}%</span>
              </div>
              <Progress
                value={pct}
                tone={c.status === "active" ? "royal" : c.status === "suspended" ? "warning" : c.status === "cancelled" ? "error" : "success"}
                className="mt-2.5"
              />
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Accumulated coin</p>
                  <p className="mt-1 text-[13.5px] font-bold text-ink num">{formatCoin(c.accumulatedCoin, c.coin)}</p>
                </div>
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Accumulated USD (est.)</p>
                  <p className="mt-1 text-[13.5px] font-bold text-ink num">{formatUsd(c.accumulatedUsd)}</p>
                </div>
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Last 30d output (est.)</p>
                  <p className="mt-1 text-[13.5px] font-bold text-ink num">{formatUsd(series.total)}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Mining output records"
              description={`${records.length} record${records.length === 1 ? "" : "s"} attributed to this contract. Illustrative estimates only.`}
              icon={TrendingUp}
            />
            {records.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No output records yet"
                description="Output records appear here as the contract generates estimated mining credits."
                className="py-10"
              />
            ) : (
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full min-w-[520px] text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-2.5 font-semibold">Date</th>
                      <th className="px-4 py-2.5 font-semibold">Coin</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                      <th className="px-5 py-2.5 text-right font-semibold">USD value (est.)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {records.slice(0, 12).map((r) => (
                      <tr key={r.id}>
                        <td className="px-5 py-2.5 text-ink num">{formatDate(r.date)}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone="gold">{r.coin}</Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-ink num">{formatCoin(r.amount, r.coin)}</td>
                        <td className="px-5 py-2.5 text-right text-ink num">{formatUsd(r.usdValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {customer && (
            <Card>
              <CardHeader title="Customer" description="Registered under your visible referral book." icon={UserRound} />
              <div className="border-t border-line px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <Avatar name={customer.fullName} tone={customer.avatarTone} size="md" />
                  <div className="min-w-0">
                    <Link href={`/admin/customers/${customer.id}`} className="block truncate font-semibold text-ink hover:text-royal">
                      {customer.fullName}
                    </Link>
                    <p className="truncate text-[12px] text-muted-strong">{customer.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <StatusBadge status={customer.status} />
                  <StatusBadge status={customer.kycStatus} />
                </div>
                <Link
                  href={`/admin/customers/${customer.id}?tab=contracts`}
                  className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-royal hover:text-royal"
                >
                  Open customer profile <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          )}

          {manage && (
            <Card>
              <CardHeader
                title="Contract lifecycle controls"
                description={
                  editable
                    ? "Suspend, cancel or reactivate this contract. Every change requires a reason and is audited."
                    : "Terminal contracts cannot be changed."
                }
                icon={ShieldCheck}
              />
              <div className="border-t border-line px-5 py-4 sm:px-6">
                {editable ? (
                  <>
                    {c.status === "active" && (
                      <Alert tone="info" className="mb-4">
                        Cancelling this contract returns <strong>{formatUsd(c.lockedRemaining)}</strong> of unearned reserved
                        balance to the customer&apos;s available USD balance and frees{" "}
                        {formatNumber(c.capacity, 2)} {c.capacityUnit} of machine capacity.
                      </Alert>
                    )}
                    <ContractStatusForm contractId={c.id} status={c.status} />
                  </>
                ) : (
                  <p className="text-[12.5px] leading-relaxed text-muted-strong">
                    This contract is <strong className="font-semibold text-ink">{statusLabel(c.status).toLowerCase()}</strong> and is
                    final. No further status changes are available.
                  </p>
                )}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Related ledger entries"
              description="Rental and refund transactions for this customer."
              icon={CircleDollarSign}
            />
            {relatedTx.length === 0 ? (
              <EmptyState icon={CircleDollarSign} title="No ledger entries" description="Rental debits and refunds for this contract appear here." className="py-8" />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {relatedTx.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 px-5 py-3 sm:px-6">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-ink">
                        {TX_TYPE_LABEL[t.type]} · <span className="font-mono text-[11.5px] font-normal text-muted-strong">{t.ref}</span>
                      </p>
                      <p className="truncate text-[11.5px] text-muted-strong">{t.description}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={cn("text-[12.5px] font-bold num", t.amount < 0 ? "text-[#b13232]" : "text-[#0f7a50]")}>
                        {t.amount < 0 ? "−" : "+"}
                        {formatCoin(Math.abs(t.amount), t.coin)}
                      </p>
                      <StatusBadge status={t.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
