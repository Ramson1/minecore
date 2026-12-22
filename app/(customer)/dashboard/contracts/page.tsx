import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, Cpu, Package, Plus, Wallet } from "lucide-react";

import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  StatCard,
  StatusBadge,
  TabLinks,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { CONTRACT_STATUSES } from "@/lib/constants";
import { contractProgress, getCustomerOverview } from "@/lib/repo";
import { daysLeft, formatCoin, formatDate, formatNumber, formatUsd } from "@/lib/utils";
import { statusLabel } from "@/lib/constants";

export const metadata: Metadata = {
  title: "My contracts",
  description: "Track every MineCore mining contract, term and estimated output.",
};

export const instant = false;

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const statusFilter = CONTRACT_STATUSES.includes(sp.status as (typeof CONTRACT_STATUSES)[number]) ? (sp.status as string) : "all";
  const overview = getCustomerOverview(user);
  const all = overview.contracts;

  const counts = {
    all: all.length,
    active: all.filter((c) => c.status === "active").length,
    completed: all.filter((c) => c.status === "completed").length,
    pending: all.filter((c) => c.status === "pending").length,
    suspended: all.filter((c) => c.status === "suspended").length,
  };
  const rows = statusFilter === "all" ? all : all.filter((c) => c.status === statusFilter);
  const totalCost = all.reduce((s, c) => s + c.totalCost, 0);
  const totalAccumUsd = all.reduce((s, c) => s + c.accumulatedUsd, 0);
  const reserved = all.filter((c) => c.status === "active" || c.status === "pending").reduce((s, c) => s + c.lockedRemaining, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Mining contracts"
        title="My contracts"
        description="Every rental contract attached to your account, with term progress and illustrative accumulated output."
        actions={
          <ButtonLink href="/dashboard/machines" variant="gold">
            <Plus className="h-4 w-4" /> Rent capacity
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="All contracts" value={all.length} hint={`${counts.active} active · ${counts.completed} completed`} icon={Package} />
        <StatCard label="Total rental cost" value={formatUsd(totalCost)} hint="Excludes pending or cancelled orders" icon={Wallet} tone="gold" />
        <StatCard label="Accumulated output (est.)" value={formatUsd(totalAccumUsd)} hint="Illustrative, not guaranteed" icon={CheckCircle2} tone="success" />
        <StatCard label="Reserved balance" value={formatUsd(reserved)} hint="Unearned rental value held in your wallet" icon={CalendarClock} tone="info" />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TabLinks
          tabs={[
            { label: "All", href: "/dashboard/contracts", active: statusFilter === "all", count: counts.all },
            { label: "Active", href: "/dashboard/contracts?status=active", active: statusFilter === "active", count: counts.active },
            { label: "Pending", href: "/dashboard/contracts?status=pending", active: statusFilter === "pending", count: counts.pending },
            { label: "Completed", href: "/dashboard/contracts?status=completed", active: statusFilter === "completed", count: counts.completed },
            { label: "Suspended", href: "/dashboard/contracts?status=suspended", active: statusFilter === "suspended", count: counts.suspended },
            { label: "Cancelled", href: "/dashboard/contracts?status=cancelled", active: statusFilter === "cancelled", count: all.filter((c) => c.status === "cancelled").length },
          ]}
        />
      </div>

      <div className="mt-4">
        {rows.length === 0 ? (
          <Card>
            <EmptyState
              icon={Cpu}
              title={statusFilter === "all" ? "No contracts yet" : `No ${statusLabel(statusFilter).toLowerCase()} contracts`}
              description={
                statusFilter === "all"
                  ? "Rent mining capacity from the marketplace to open your first contract. Hosting, power and maintenance are included."
                  : "Try another status filter or view all of your contracts."
              }
              action={
                statusFilter === "all" ? (
                  <ButtonLink href="/dashboard/machines" variant="primary">
                    Browse machines <ArrowRight className="h-4 w-4" />
                  </ButtonLink>
                ) : (
                  <ButtonLink href="/dashboard/contracts" variant="outline">
                    View all contracts
                  </ButtonLink>
                )
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {rows.map((c) => {
              const pct = Math.round(contractProgress(c));
              const left = daysLeft(c.endDate);
              const elapsed = Math.min(c.durationDays, Math.max(0, c.durationDays - left));
              return (
                <Card key={c.id} className="p-5 transition-shadow hover:shadow-[0_22px_50px_-32px_rgba(16,42,70,0.4)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={c.status} />
                        <Badge tone="gold">{c.coin}</Badge>
                      </div>
                      <h3 className="mt-2.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                        <Link href={`/dashboard/contracts/${c.id}`} className="hover:text-royal">
                          {c.machineName}
                        </Link>
                      </h3>
                      <p className="mt-0.5 text-[12px] text-muted-strong num">
                        {c.code} · {formatNumber(c.capacity, 2)} {c.capacityUnit} · {c.durationDays} days
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Total cost</p>
                      <p className="font-display text-[18px] font-extrabold text-ink num">{formatUsd(c.totalCost)}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-muted-strong">
                        {formatDate(c.startDate)} → {formatDate(c.endDate)}
                      </span>
                      <span className="font-semibold text-ink num">
                        {c.status === "active" ? `${left} days left` : `${pct}%`}
                      </span>
                    </div>
                    <Progress value={pct} tone={c.status === "active" ? "royal" : c.status === "suspended" ? "warning" : "success"} className="mt-2" />
                    <div className="mt-1.5 flex items-center justify-between text-[11.5px] text-muted-strong">
                      <span>{elapsed} of {c.durationDays} days elapsed</span>
                      <span className="num">{pct}%</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-line bg-[#fafbfd] p-3">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Accumulated (est.)</p>
                      <p className="mt-0.5 text-[13.5px] font-bold text-ink num">{formatCoin(c.accumulatedCoin, c.coin)}</p>
                      <p className="text-[11.5px] text-muted-strong num">≈ {formatUsd(c.accumulatedUsd)}</p>
                    </div>
                    <div className="border-l border-line pl-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Reserved remaining</p>
                      <p className="mt-0.5 text-[13.5px] font-bold text-ink num">{formatUsd(c.lockedRemaining)}</p>
                      <p className="text-[11.5px] text-muted-strong">Held in USD balance</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <Link
                      href={`/dashboard/contracts/${c.id}`}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#163e63] to-[#0f2c49] px-3.5 text-[13px] font-semibold text-white transition hover:from-[#1a4a76]"
                    >
                      View contract <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/dashboard/checkout/${c.machineId}`}
                      className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#cfd8e3] px-3.5 text-[13px] font-semibold text-ink transition hover:border-royal hover:text-royal"
                    >
                      Rent again
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
