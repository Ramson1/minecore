import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Cpu,
  LifeBuoy,
  ReceiptText,
  ShieldAlert,
  Wallet,
} from "lucide-react";

import { AreaChart } from "@/components/charts";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  Progress,
  RiskNote,
  StatusBadge,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { COINS } from "@/lib/constants";
import { contractProgress, getContract, listMiningByUser, miningSeries } from "@/lib/repo";
import { daysBetween, daysLeft, formatCoin, formatDate, formatDateTime, formatNumber, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contract detail",
  description: "Contract terms, progress and illustrative mining output.",
};

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

export const instant = false;

export default async function ContractDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ rented?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireCustomer();
  const contract = getContract(id);
  if (!contract || contract.userId !== user.id) notFound();

  const pct = Math.round(contractProgress(contract));
  const left = daysLeft(contract.endDate);
  const elapsed = daysBetween(contract.startDate, new Date()) < 0 ? 0 : Math.min(contract.durationDays, Math.max(0, contract.durationDays - left));
  const coin = COINS[contract.coin];
  const records = listMiningByUser(user.id).filter((m) => m.contractId === contract.id);
  const series = miningSeries(records, 30);
  const chartData = series.labels.map((label, i) => ({ label: shortDay(label), value: series.values[i] }));
  const estRemainingCoin = contract.lockedRemaining > 0 ? null : null;
  void estRemainingCoin;

  const today = new Date();
  const timeline = [
    { label: "Contract created", date: formatDateTime(contract.createdAt), done: true, icon: CheckCircle2 },
    { label: "Contract started", date: formatDateTime(contract.startDate), done: true, icon: CalendarDays },
    {
      label: contract.status === "completed" ? "Contract completed" : contract.status === "cancelled" ? "Contract cancelled" : contract.status === "suspended" ? "Contract suspended" : "Contract ends",
      date: formatDate(contract.endDate),
      done: contract.status === "completed" || today >= new Date(contract.endDate),
      icon: Clock,
    },
  ];

  return (
    <div>
      <Link
        href="/dashboard/contracts"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All contracts
      </Link>

      {sp.rented === "1" && (
        <Alert tone="success" icon={CheckCircle2} title="Contract activated" className="mb-5">
          Your rental is live. Capacity has been assigned and estimated output will accumulate here. Contract{" "}
          <strong className="font-semibold">{contract.code}</strong>.
        </Alert>
      )}

      {contract.status === "suspended" && (
        <Alert tone="warning" icon={ShieldAlert} title="Contract suspended" className="mb-5">
          This contract is temporarily paused while our operations team reviews it. Estimated output is not accruing
          during the suspension. Contact support if you need more detail.
        </Alert>
      )}

      {/* Hero strip */}
      <div className="on-dark relative mb-5 overflow-hidden rounded-[24px] bg-liquid-dark p-5 shadow-[0_28px_70px_-40px_rgba(5,15,28,0.8)] sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-line-grid opacity-40" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={contract.status} />
              <span className="rounded-full border border-champagne/30 bg-champagne/10 px-2.5 py-1 text-[11px] font-semibold text-champagne">
                {coin.symbol} · {coin.network}
              </span>
              <span className="font-mono text-[11.5px] text-white/50">{contract.code}</span>
            </div>
            <h1 className="mt-3 font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-[34px]">
              {contract.machineName}
            </h1>
            <p className="mt-2 text-[13.5px] text-white/60 num">
              {formatNumber(contract.capacity, 2)} {contract.capacityUnit} · {contract.durationDays} days ·{" "}
              {formatUsd(contract.pricePerUnitDay)}/{contract.capacityUnit}/day
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/dashboard/checkout/${contract.machineId}`} variant="dark">
              <Cpu className="h-4 w-4" /> Rent again
            </ButtonLink>
            <ButtonLink href="/dashboard/support" variant="gold">
              <LifeBuoy className="h-4 w-4" /> Get support
            </ButtonLink>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">Term progress</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-display text-[22px] font-extrabold text-white num">{pct}%</span>
              <span className="text-[11.5px] text-white/55 num">
                {contract.status === "active" ? `${left} days left` : `${elapsed}/${contract.durationDays} days`}
              </span>
            </div>
            <Progress value={pct} tone="gold" className="mt-2 !bg-white/15" />
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">Accumulated · est.</p>
            <p className="mt-1 font-display text-[22px] font-extrabold text-white num">{formatCoin(contract.accumulatedCoin, contract.coin)}</p>
            <p className="text-[11.5px] text-white/55 num">≈ {formatUsd(contract.accumulatedUsd)} at reference price</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/50">Total contract cost</p>
            <p className="mt-1 font-display text-[22px] font-extrabold text-white num">{formatUsd(contract.totalCost)}</p>
            <p className="text-[11.5px] text-white/55 num">incl. {formatUsd(contract.serviceFee)} service fee</p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Estimated output · last 30 days"
              description="Illustrative daily value attributed to this contract. Not a forecast or guarantee."
              icon={Activity}
            />
            <div className="px-3 pb-3 sm:px-4">
              <AreaChart data={chartData} height={200} tone="gold" label="Illustrative daily output for this contract" />
            </div>
            <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3">
              {[
                { k: "Last 30 days (est.)", v: formatUsd(series.total) },
                { k: "Total accumulated (est.)", v: formatUsd(contract.accumulatedUsd) },
                { k: "Payout frequency", v: contract.payoutFrequency },
              ].map((s) => (
                <div key={s.k} className="bg-white px-4 py-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">{s.k}</p>
                  <p className="mt-1 text-[14px] font-bold text-ink num">{s.v}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Contract terms" description="Fixed at checkout and recorded in your transaction history." icon={ReceiptText} />
            <dl className="grid gap-px border-t border-line bg-line sm:grid-cols-2">
              {[
                ["Contract code", contract.code],
                ["Machine", contract.machineName],
                ["Assigned capacity", `${formatNumber(contract.capacity, 2)} ${contract.capacityUnit}`],
                ["Duration", `${contract.durationDays} days`],
                ["Rental price", `${formatUsd(contract.pricePerUnitDay)} / ${contract.capacityUnit} / day`],
                ["Rental cost", formatUsd(contract.totalCost - contract.serviceFee)],
                ["Service fee", formatUsd(contract.serviceFee)],
                ["Total cost", formatUsd(contract.totalCost)],
                ["Start date", formatDateTime(contract.startDate)],
                ["End date", formatDateTime(contract.endDate)],
                ["Payout asset", `${coin.name} (${contract.coin})`],
                ["Reserved balance remaining", formatUsd(contract.lockedRemaining)],
              ].map(([k, v]) => (
                <div key={k} className="bg-white px-5 py-3">
                  <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">{k}</dt>
                  <dd className="mt-0.5 text-[13.5px] font-semibold text-ink num">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Contract timeline" icon={Clock} />
            <ol className="border-t border-line px-5 py-4">
              {timeline.map((t, i) => (
                <li key={t.label} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < timeline.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-16px)] w-px bg-line" aria-hidden="true" />}
                  <span
                    className={`relative flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full ring-4 ring-white ${
                      t.done ? "bg-[#102a46] text-champagne" : "bg-[#eef2f6] text-muted-strong"
                    }`}
                  >
                    <t.icon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{t.label}</p>
                    <p className="mt-0.5 text-[12px] text-muted-strong num">{t.date}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardHeader title="Payouts & wallet" icon={Wallet} />
            <div className="border-t border-line px-5 py-4">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="text-muted-strong">Payout asset</span>
                <Badge tone="gold">{contract.coin}</Badge>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted-strong">
                Estimated output accrues to this contract and is reflected in your wallet and performance reports.
                Withdrawals are reviewed by our finance team before payout.
              </p>
              <div className="mt-4 grid gap-2">
                <ButtonLink href="/dashboard/wallet" variant="outline" size="sm">
                  Open wallet
                </ButtonLink>
                <ButtonLink href="/dashboard/transactions" variant="ghost" size="sm">
                  View transactions
                </ButtonLink>
              </div>
            </div>
          </Card>

          <RiskNote>
            Estimated output is illustrative and based on current network conditions and reference prices. Actual mining
            results vary and may be lower, or zero. Read the{" "}
            <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
              Mining Risk Disclosure
            </Link>
            .
          </RiskNote>
        </div>
      </div>
    </div>
  );
}
