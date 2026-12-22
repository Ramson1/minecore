import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, CircleDollarSign, Package, Search, TrendingUp, Wallet } from "lucide-react";

import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Progress,
  StatCard,
  StatusBadge,
  TabLinks,
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import { CONTRACT_STATUSES, statusLabel } from "@/lib/constants";
import { contractProgress, getAdminBook, getSettings } from "@/lib/repo";
import { formatDate, formatNumber, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contracts",
  description: "Rental contracts in your MineCore referral book, scoped to the customers you can see.",
};

export const instant = false;

export default async function AdminContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const admin = await requireAdmin("contracts.view");
  const sp = await searchParams;
  const book = getAdminBook(admin);
  const settings = getSettings();
  const all = [...book.contracts].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const customerMap = new Map(book.customers.map((c) => [c.id, c]));

  const statusFilter = CONTRACT_STATUSES.includes(sp.status as (typeof CONTRACT_STATUSES)[number]) ? (sp.status as string) : "all";
  const q = (sp.q ?? "").trim().toLowerCase();

  const counts = {
    all: all.length,
    active: all.filter((c) => c.status === "active").length,
    pending: all.filter((c) => c.status === "pending").length,
    completed: all.filter((c) => c.status === "completed").length,
    suspended: all.filter((c) => c.status === "suspended").length,
    cancelled: all.filter((c) => c.status === "cancelled").length,
  };

  const filtered = all.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (q) {
      const cust = customerMap.get(c.userId);
      const hay = `${c.code} ${c.machineName} ${c.coin} ${cust?.fullName ?? ""} ${cust?.email ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalCost = all.filter((c) => c.status !== "cancelled").reduce((s, c) => s + c.totalCost, 0);
  const totalAccum = all.reduce((s, c) => s + c.accumulatedUsd, 0);
  const reserved = all.filter((c) => c.status === "active" || c.status === "pending").reduce((s, c) => s + c.lockedRemaining, 0);
  const scopeLabel = admin.role === "super_admin" ? "all customer books" : `book ${admin.referralCode ?? "—"}`;

  const tabs = [
    { label: "All", href: "/admin/contracts", active: statusFilter === "all", count: counts.all },
    { label: "Active", href: "/admin/contracts?status=active", active: statusFilter === "active", count: counts.active },
    { label: "Pending", href: "/admin/contracts?status=pending", active: statusFilter === "pending", count: counts.pending },
    { label: "Completed", href: "/admin/contracts?status=completed", active: statusFilter === "completed", count: counts.completed },
    { label: "Suspended", href: "/admin/contracts?status=suspended", active: statusFilter === "suspended", count: counts.suspended },
    { label: "Cancelled", href: "/admin/contracts?status=cancelled", active: statusFilter === "cancelled", count: counts.cancelled },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Mining contracts"
        title="Contracts"
        description={`Rental contracts across ${scopeLabel}. Status changes notify the customer and are recorded in the audit trail.`}
        actions={
          can(admin, "finance.view") ? (
            <ButtonLink href="/admin/reports" variant="outline">
              <Wallet className="h-4 w-4" /> Financial reports
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total contracts" value={all.length} hint={`${counts.active} active · ${counts.pending} pending`} icon={Package} />
        <StatCard
          label="Contracted rental value"
          value={formatUsd(totalCost)}
          hint="Excludes cancelled contracts"
          icon={CircleDollarSign}
          tone="gold"
        />
        <StatCard
          label="Accumulated output (est.)"
          value={formatUsd(totalAccum)}
          hint="Illustrative contract records · not guaranteed"
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="Reserved customer balance"
          value={formatUsd(reserved)}
          hint="Unearned rental value still held in customer wallets"
          icon={CalendarClock}
          tone="info"
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <TabLinks tabs={tabs} />
        <form method="get" className="flex w-full gap-2 lg:w-auto lg:max-w-md">
          {statusFilter !== "all" && <input type="hidden" name="status" value={statusFilter} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
            <Input
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Search code, customer, machine…"
              aria-label="Search contracts"
              className="!pl-9"
            />
          </div>
          <Button type="submit" variant="primary" size="md">
            Search
          </Button>
        </form>
      </div>

      <div className="mt-4">
        {filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={Package}
              title={all.length === 0 ? "No contracts in your book yet" : "No contracts match these filters"}
              description={
                all.length === 0
                  ? "When customers in your book rent mining capacity, their contracts will appear here."
                  : "Try another status tab or clear the search term."
              }
              action={
                all.length === 0 ? (
                  can(admin, "customers.view") ? (
                    <ButtonLink href="/admin/customers" variant="outline">
                      View customers
                    </ButtonLink>
                  ) : undefined
                ) : (
                  <ButtonLink href="/admin/contracts" variant="outline">
                    Reset filters
                  </ButtonLink>
                )
              }
            />
          </Card>
        ) : (
          <>
            <Card className="hidden overflow-hidden lg:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1020px] text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-3 font-semibold">Contract</th>
                      <th className="px-4 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Machine</th>
                      <th className="px-4 py-3 text-right font-semibold">Capacity</th>
                      <th className="px-4 py-3 font-semibold">Term</th>
                      <th className="px-4 py-3 text-right font-semibold">Cost</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Open</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((c) => {
                      const cust = customerMap.get(c.userId);
                      const pct = Math.round(contractProgress(c));
                      return (
                        <tr key={c.id} className="align-middle hover:bg-[#fafbfd]">
                          <td className="px-5 py-3">
                            <Link href={`/admin/contracts/${c.id}`} className="font-mono text-[12px] font-semibold text-ink hover:text-royal">
                              {c.code}
                            </Link>
                            <p className="mt-0.5 text-[11px] text-muted-strong">Created {formatDate(c.createdAt)}</p>
                          </td>
                          <td className="px-4 py-3">
                            {cust ? (
                              <div className="flex items-center gap-2.5">
                                <Avatar name={cust.fullName} tone={cust.avatarTone} size="sm" />
                                <div className="min-w-0">
                                  <Link href={`/admin/customers/${cust.id}`} className="block truncate font-semibold text-ink hover:text-royal">
                                    {cust.fullName}
                                  </Link>
                                  <p className="truncate text-[11px] text-muted-strong">{cust.email}</p>
                                </div>
                              </div>
                            ) : (
                              <span className="text-muted-strong">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="max-w-[190px] truncate font-medium text-ink">{c.machineName}</p>
                            <p className="text-[11px] text-muted-strong">
                              Payout coin <Badge tone="gold">{c.coin}</Badge>
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right text-ink num">
                            {formatNumber(c.capacity, 2)} {c.capacityUnit}
                            <p className="text-[11px] text-muted-strong">{c.durationDays} days</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-[11.5px] text-muted-strong num">
                              {formatDate(c.startDate)} → {formatDate(c.endDate)}
                            </p>
                            <Progress value={pct} tone={c.status === "active" ? "royal" : c.status === "suspended" ? "warning" : "success"} className="mt-1.5 w-28" />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <p className="font-semibold text-ink num">{formatUsd(c.totalCost)}</p>
                            <p className="text-[11px] text-muted-strong num">est. {formatUsd(c.accumulatedUsd)}</p>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Link
                              href={`/admin/contracts/${c.id}`}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-semibold text-royal transition-colors hover:bg-[#eef3f8] hover:text-navy"
                            >
                              View <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="grid gap-4 md:grid-cols-2 lg:hidden">
              {filtered.map((c) => {
                const cust = customerMap.get(c.userId);
                const pct = Math.round(contractProgress(c));
                return (
                  <Card key={c.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={c.status} />
                          <Badge tone="gold">{c.coin}</Badge>
                        </div>
                        <Link href={`/admin/contracts/${c.id}`} className="mt-2 block truncate font-display text-[15.5px] font-bold text-ink">
                          {c.machineName}
                        </Link>
                        <p className="font-mono text-[11.5px] text-muted-strong">{c.code}</p>
                      </div>
                      <p className="shrink-0 font-display text-[16px] font-extrabold text-ink num">{formatUsd(c.totalCost)}</p>
                    </div>
                    <div className="mt-3 rounded-xl border border-line bg-[#fafbfd] px-3 py-2.5 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-strong">Customer</span>
                        <Link href={`/admin/customers/${c.userId}`} className="truncate font-semibold text-ink hover:text-royal">
                          {cust?.fullName ?? "—"}
                        </Link>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-muted-strong">Capacity &amp; term</span>
                        <span className="font-semibold text-ink num">
                          {formatNumber(c.capacity, 2)} {c.capacityUnit} · {c.durationDays}d
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-muted-strong">Dates</span>
                        <span className="font-semibold text-ink num">
                          {formatDate(c.startDate)} → {formatDate(c.endDate)}
                        </span>
                      </div>
                    </div>
                    <Progress value={pct} tone={c.status === "active" ? "royal" : c.status === "suspended" ? "warning" : "success"} className="mt-3" />
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-muted-strong num">Est. accumulated {formatUsd(c.accumulatedUsd)}</span>
                      <ButtonLink href={`/admin/contracts/${c.id}`} variant="primary" size="sm">
                        View contract <ArrowRight className="h-3.5 w-3.5" />
                      </ButtonLink>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {filtered.length > 0 && statusFilter !== "all" && (
        <p className="mt-4 text-[12px] text-muted-strong">
          Showing <strong className="font-semibold text-ink">{filtered.length}</strong> {statusLabel(statusFilter).toLowerCase()} contract
          {filtered.length === 1 ? "" : "s"} in {scopeLabel}. Service fee configured on contracts: {settings.rental.serviceFeePct}%.
        </p>
      )}
    </div>
  );
}
