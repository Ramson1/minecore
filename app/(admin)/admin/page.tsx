import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleDollarSign,
  Coins,
  Cpu,
  Gauge,
  Headset,
  Landmark,
  Package,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import { AreaChart, BarChart, DonutChart } from "@/components/charts";
import { CopyButton } from "@/components/controls";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Progress,
  RiskNote,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import { BRAND, TX_TYPE_LABEL, roleLabel } from "@/lib/constants";
import { getDb } from "@/lib/demo/store";
import {
  getAdminBook,
  getAdminOverview,
  getSettings,
  getVisibleActivity,
  getVisibleAudit,
  lastNDates,
  miningSeries,
  miningTotals,
} from "@/lib/repo";
import { compactUsd, formatDate, formatDateTime, formatNumber, formatUsd, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin overview",
  description: "Scoped operations, finance and customer book overview for MineCore administrators.",
};

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

export const instant = false;

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string; reset?: string }>;
}) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const overview = getAdminOverview(user);
  const book = getAdminBook(user);
  const settings = getSettings();
  const db = getDb();
  const series = miningSeries(book.mining, 30);
  const totals = miningTotals(book.mining);

  const canCustomers = can(user, "customers.view");
  const canDeposits = can(user, "deposits.view");
  const canWithdrawals = can(user, "withdrawals.view");
  const canContracts = can(user, "contracts.view");
  const canSupport = can(user, "support.view");
  const canOperations = can(user, "operations.view");
  const canFinance = can(user, "finance.view");
  const canLogs = can(user, "logs.view");
  const canAudit = can(user, "audit.view");
  const canMachines = can(user, "machines.view");

  /* 30-day finance trend built from the scoped book */
  const keys = lastNDates(30);
  const idx = new Map(keys.map((k, i) => [k, i]));
  const depositDays = new Array(30).fill(0) as number[];
  const withdrawalDays = new Array(30).fill(0) as number[];
  const revenueDays = new Array(30).fill(0) as number[];
  for (const d of book.deposits) {
    if (d.status !== "confirmed") continue;
    const i = idx.get(d.createdAt.slice(0, 10));
    if (i !== undefined) depositDays[i] += d.usdValue;
  }
  for (const w of book.withdrawals) {
    if (w.status !== "completed" && w.status !== "processing") continue;
    const i = idx.get(w.createdAt.slice(0, 10));
    if (i !== undefined) withdrawalDays[i] += w.usdValue;
  }
  for (const t of book.transactions) {
    const i = idx.get(t.createdAt.slice(0, 10));
    if (i === undefined) continue;
    if (t.type === "rental" && t.status === "completed") revenueDays[i] += t.usdValue;
  }
  const totalDep30 = depositDays.reduce((s, v) => s + v, 0);
  const totalWd30 = withdrawalDays.reduce((s, v) => s + v, 0);
  const revenueSeries = keys.map((k, i) => ({ label: shortDay(k), value: Math.round(revenueDays[i] * 100) / 100 }));
  const miningChart = series.labels.map((k, i) => ({ label: shortDay(k), value: series.values[i] }));
  const recentRevenue = revenueSeries.filter((_, i) => i % 3 === 0 || i === 29);

  /* Pending queues */
  const pendingDeposits = book.deposits
    .filter((d) => d.status === "pending" || d.status === "processing")
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const pendingWithdrawals = book.withdrawals
    .filter((w) => w.status === "pending" || w.status === "verification_required" || w.status === "processing")
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const openTickets = book.tickets
    .filter((t) => t.status === "open" || t.status === "pending")
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  const maintenanceMachines = db.machines.filter((m) => m.status === "maintenance");

  /* Governance snapshots */
  const recentAudit = canAudit ? getVisibleAudit(user).slice(0, 6) : [];
  const recentActivity = canLogs ? getVisibleActivity(user).slice(0, 7) : [];

  /* Book distribution by status */
  const customerStatus = [
    { label: "Active", value: overview.activeCustomers },
    { label: "Verified KYC", value: overview.verifiedCustomers },
    { label: "Suspended / restricted", value: overview.suspendedCustomers },
    { label: "Other", value: Math.max(0, overview.totalCustomers - overview.activeCustomers - overview.suspendedCustomers) },
  ].filter((s) => s.value > 0);

  const capacityPct = overview.totalCapacity > 0 ? (overview.usedCapacity / overview.totalCapacity) * 100 : 0;
  const referralLink = `https://${BRAND.domain}/r/${user.referralCode ?? ""}`;
  const firstName = user.fullName.split(" ")[0];

  return (
    <div>
      <PageHeader
        eyebrow={`${formatDate(new Date())} · ${roleLabel(user.role)}`}
        title={`Welcome back, ${firstName}`}
        description={
          user.role === "super_admin"
            ? "Platform-wide operations snapshot across every customer book, the mining fleet and the finance queues."
            : `Scoped console for your referral book (${user.referralCode ?? "—"}). You only see customers registered under your code.`
        }
        actions={
          <>
            {canCustomers && (
              <ButtonLink href="/admin/customers" variant="outline">
                <Users className="h-4 w-4" /> Customers
              </ButtonLink>
            )}
            {canDeposits ? (
              <ButtonLink href="/admin/deposits" variant="gold">
                <Coins className="h-4 w-4" /> Review queue
                {overview.pendingDeposits > 0 && (
                  <span className="rounded-full bg-[#1d1708]/15 px-1.5 py-0.5 text-[10.5px] font-extrabold leading-none num">
                    {overview.pendingDeposits}
                  </span>
                )}
              </ButtonLink>
            ) : canWithdrawals ? (
              <ButtonLink href="/admin/withdrawals" variant="gold">
                <Landmark className="h-4 w-4" /> Payout queue
              </ButtonLink>
            ) : canContracts ? (
              <ButtonLink href="/admin/contracts" variant="gold">
                <Package className="h-4 w-4" /> Contracts
              </ButtonLink>
            ) : null}
          </>
        }
      />

      {sp.denied === "1" && (
        <Alert tone="warning" icon={ShieldAlert} title="Permission required" className="mb-5">
          Your role does not include access to that console section. Ask a super administrator to review your role
          permissions if you need it.
        </Alert>
      )}
      {sp.reset === "1" && (
        <Alert tone="success" icon={CheckCircle2} title="Demo data reset" className="mb-5">
          The in-memory demo store was rebuilt from seed data. All customers, machines, contracts, deposits, withdrawals,
          tickets and audit records are back to their baseline state.
        </Alert>
      )}
      {settings.maintenanceMode && (
        <Alert tone="warning" icon={AlertTriangle} title="Maintenance mode is on" className="mb-5">
          {settings.maintenanceMessage}
        </Alert>
      )}

      {/* Primary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customers in book"
          value={overview.totalCustomers}
          hint={`${overview.activeCustomers} active · ${overview.verifiedCustomers} KYC verified`}
          icon={Users}
          href={canCustomers ? "/admin/customers" : undefined}
        />
        <StatCard
          label="Rental revenue"
          value={formatUsd(overview.rentalRevenueUsd)}
          hint={`${overview.activeContracts} active · ${overview.completedContracts} completed contracts`}
          icon={CircleDollarSign}
          tone="gold"
          href={canFinance ? "/admin/reports" : canContracts ? "/admin/contracts" : undefined}
        />
        <StatCard
          label="Confirmed deposits"
          value={formatUsd(overview.totalDepositsUsd)}
          hint={`${overview.pendingDeposits} awaiting verification`}
          icon={Wallet}
          tone="success"
          href={canDeposits ? "/admin/deposits" : undefined}
        />
        <StatCard
          label="Paid & processing withdrawals"
          value={formatUsd(overview.totalWithdrawalsUsd)}
          hint={`${overview.pendingWithdrawals} in the approval queue`}
          icon={Landmark}
          tone="info"
          href={canWithdrawals ? "/admin/withdrawals" : undefined}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Mining output (est.)"
          value={formatUsd(overview.totalMiningOutputUsd)}
          hint="Illustrative accumulated contract output · not guaranteed"
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="Fleet capacity used"
          value={`${Math.round(capacityPct)}%`}
          hint={`${formatNumber(overview.usedCapacity, 0)} of ${formatNumber(overview.totalCapacity, 0)} TH/s equivalent`}
          icon={Gauge}
          href={canOperations || canMachines ? "/admin/machines" : undefined}
        />
        <StatCard
          label="Pending transactions"
          value={overview.pendingTransactions}
          hint="Customer ledger entries still settling"
          icon={Activity}
          tone="warning"
        />
        <StatCard
          label="Open support tickets"
          value={openTickets.length}
          hint={`${book.tickets.length} tickets in your book`}
          icon={Headset}
          href={canSupport ? "/admin/support" : undefined}
        />
      </div>

      {/* Referral book link */}
      <Card className="mt-5 overflow-hidden">
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="gold">Your referral book</Badge>
              <span className="font-mono text-[13px] font-bold tracking-wide text-ink">{user.referralCode ?? "—"}</span>
            </div>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-strong">
              Every customer who registers with this code is attached to your referral book. You can view and manage only
              the customers, contracts, deposits, withdrawals and tickets in your own book.
              {user.role === "super_admin" && " As super administrator you can see every book on the platform."}
            </p>
            <p className="mt-2 flex items-center gap-1.5 truncate font-mono text-[12px] text-royal">
              <Link href={`/r/${user.referralCode ?? ""}`} className="inline-flex items-center gap-1 hover:underline">
                {referralLink} <ArrowUpRight className="h-3 w-3" />
              </Link>
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CopyButton value={user.referralCode ?? ""} label="Copy code" size="md" variant="outline" />
            <CopyButton value={referralLink} label="Copy sign-up link" size="md" variant="primary" />
          </div>
        </div>
      </Card>

      {/* Charts */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Card className="flex flex-col">
          <CardHeader
            title="Mining output · last 30 days"
            description="Illustrative daily USD value attributed to contracts in your book. Estimates vary with network difficulty and coin price."
            icon={Activity}
          />
          <div className="px-2 pb-2 sm:px-4">
            <AreaChart
              data={miningChart}
              label="Illustrative daily mining output for your book over the last 30 days"
              height={220}
              tone="royal"
              emptyLabel="No mining records in the last 30 days."
            />
          </div>
          <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
            {[
              { k: "Today", v: formatUsd(totals.todayUsd) },
              { k: "Last 7 days", v: formatUsd(totals.weekUsd) },
              { k: "Last 30 days", v: formatUsd(totals.monthUsd) },
            ].map((s) => (
              <div key={s.k} className="bg-white px-4 py-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">{s.k}</p>
                <p className="mt-1 font-display text-[16px] font-extrabold text-ink num">{s.v}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="Net flow · last 30 days"
            description="Confirmed deposits vs processed withdrawals in your book."
            icon={Coins}
          />
          <div className="flex-1 px-5 pb-5 sm:px-6">
            <BarChart
              data={[
                { label: "Deposits", value: Math.round(totalDep30) },
                { label: "Withdrawals", value: Math.round(totalWd30) },
                { label: "Net", value: Math.max(0, Math.round(totalDep30 - totalWd30)) },
              ]}
              height={150}
              tone="gold"
              label="Deposits, withdrawals and net flow over the last 30 days"
              emptyLabel="No settled flows in the last 30 days."
            />
            <dl className="mt-4 space-y-2 border-t border-line pt-3 text-[12.5px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-strong">Confirmed deposits</dt>
                <dd className="font-semibold text-ink num">{formatUsd(totalDep30)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-strong">Paid &amp; processing withdrawals</dt>
                <dd className="font-semibold text-ink num">{formatUsd(totalWd30)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-strong">Net customer flow</dt>
                <dd className={`font-semibold num ${totalDep30 - totalWd30 >= 0 ? "text-[#0f7a50]" : "text-[#b13232]"}`}>
                  {totalDep30 - totalWd30 >= 0 ? "+" : "−"}
                  {formatUsd(Math.abs(totalDep30 - totalWd30))}
                </dd>
              </div>
            </dl>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* Revenue trend */}
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader
            title="Rental revenue recorded"
            description="Completed rental debits in the books you can see, sampled every three days across the last 30 days."
            icon={CircleDollarSign}
            action={
              canFinance ? (
                <Link href="/admin/reports" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Financial reports <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
            }
          />
          <div className="px-2 pb-3 sm:px-4">
            <BarChart
              data={recentRevenue.map((d) => ({ label: d.label, value: d.value }))}
              height={170}
              tone="gold"
              label="Rental revenue by day over the last 30 days"
              emptyLabel="No completed rental transactions in the last 30 days."
            />
          </div>
        </Card>

        {/* Customer mix */}
        <Card>
          <CardHeader title="Customer book mix" description="Account status distribution in your book." icon={Users} />
          <div className="px-5 pb-5 sm:px-6">
            {customerStatus.length ? (
              <DonutChart
                slices={customerStatus}
                size={150}
                thickness={15}
                centerValue={String(overview.totalCustomers)}
                centerLabel="customers"
              />
            ) : (
              <EmptyState icon={Users} title="No customers yet" description="Share your referral code to start building your book." />
            )}
          </div>
        </Card>
      </div>

      {/* Queues + governance */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {canDeposits && (
          <Card className="flex flex-col">
            <CardHeader
              title="Deposit verification"
              description={`${pendingDeposits.length} waiting in your book`}
              icon={Coins}
              action={
                <Link href="/admin/deposits" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            {pendingDeposits.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Queue is clear" description="No deposits are waiting for verification." className="py-8" />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {pendingDeposits.slice(0, 4).map((d) => {
                  const c = db.profiles.find((p) => p.id === d.userId);
                  return (
                    <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink">{c?.fullName ?? "Customer"}</p>
                        <p className="truncate text-[11.5px] text-muted-strong num">
                          {d.ref} · {d.method === "crypto" ? (d.network ?? d.asset) : "Bank transfer"} · {timeAgo(d.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[13px] font-bold text-ink num">{formatUsd(d.usdValue)}</p>
                        <StatusBadge status={d.status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        {canWithdrawals && (
          <Card className="flex flex-col">
            <CardHeader
              title="Withdrawal approvals"
              description={`${pendingWithdrawals.length} in the payout queue`}
              icon={Landmark}
              action={
                <Link href="/admin/withdrawals" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            {pendingWithdrawals.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Queue is clear" description="No withdrawals are awaiting a decision." className="py-8" />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {pendingWithdrawals.slice(0, 4).map((w) => {
                  const c = db.profiles.find((p) => p.id === w.userId);
                  return (
                    <li key={w.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink">{c?.fullName ?? "Customer"}</p>
                        <p className="truncate text-[11.5px] text-muted-strong num">
                          {w.ref} · {w.method === "crypto" ? (w.network ?? w.asset) : "Bank transfer"} · {timeAgo(w.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[13px] font-bold text-ink num">{formatUsd(w.usdValue)}</p>
                        <StatusBadge status={w.status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        <Card className="flex flex-col">
          <CardHeader
            title="Fleet & operations"
            description={`${db.machines.length} machines · ${maintenanceMachines.length} in maintenance`}
            icon={Cpu}
            action={
              canOperations ? (
                <Link href="/admin/operations" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Operations <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
            }
          />
          <div className="space-y-3 border-t border-line px-5 py-4 sm:px-6">
            <div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-muted-strong">Fleet capacity utilization</span>
                <span className="font-semibold text-ink num">{capacityPct.toFixed(1)}%</span>
              </div>
              <Progress value={capacityPct} tone={capacityPct > 85 ? "warning" : "royal"} className="mt-2" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-line bg-[#fafbfd] px-3 py-2.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Used capacity</p>
                <p className="mt-0.5 text-[14px] font-bold text-ink num">{formatNumber(overview.usedCapacity, 0)}</p>
              </div>
              <div className="rounded-xl border border-line bg-[#fafbfd] px-3 py-2.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Available</p>
                <p className="mt-0.5 text-[14px] font-bold text-ink num">
                  {formatNumber(overview.totalCapacity - overview.usedCapacity, 0)}
                </p>
              </div>
            </div>
            {maintenanceMachines.length > 0 && (
              <div className="rounded-xl border border-[#ecdcbd] bg-[#fbf7ef] px-3 py-2.5 text-[12px] leading-relaxed text-[#6c5120]">
                <span className="font-semibold">Maintenance:</span>{" "}
                {maintenanceMachines.map((m) => m.name).join(", ")}
              </div>
            )}
            {canSupport && openTickets.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-[#fafbfd] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-ink">
                    {openTickets.length} open support ticket{openTickets.length === 1 ? "" : "s"}
                  </p>
                  <p className="truncate text-[11.5px] text-muted-strong">
                    Latest: {openTickets[0].ref} · {openTickets[0].subject}
                  </p>
                </div>
                <Link href="/admin/support" className="shrink-0 text-[12px] font-semibold text-royal hover:text-navy">
                  View
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Audit + activity */}
      {(canAudit || canLogs) && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {canAudit && (
            <Card>
              <CardHeader
                title="Recent audit trail"
                description="Administrator actions recorded against your visible scope."
                icon={ShieldCheck}
                action={
                  <Link href="/admin/audit" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                    Full trail <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
              {recentAudit.length === 0 ? (
                <EmptyState icon={ShieldCheck} title="No audit records yet" description="Administrative actions appear here as they happen." className="py-8" />
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {recentAudit.map((a) => (
                    <li key={a.id} className="flex items-start gap-3 px-5 py-3 sm:px-6">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eef3f8] font-mono text-[10px] font-bold text-royal">
                        #{a.seq}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-ink">{a.summary}</p>
                        <p className="mt-0.5 text-[11.5px] text-muted-strong">
                          {a.adminName} · <span className="font-mono">{a.action}</span> · {timeAgo(a.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {canLogs && (
            <Card>
              <CardHeader
                title="Recent activity"
                description="Customer and system events visible to your role."
                icon={Activity}
                action={
                  <Link href="/admin/activity" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                    Activity logs <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
              {recentActivity.length === 0 ? (
                <EmptyState icon={Activity} title="No activity yet" description="Customer and admin events will show up here." className="py-8" />
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {recentActivity.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-3 px-5 py-3 sm:px-6">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-ink">
                          {e.action} <span className="font-normal text-muted-strong">· {e.actorName}</span>
                        </p>
                        <p className="truncate text-[11.5px] text-muted-strong">{e.description}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-strong num">{formatDateTime(e.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Quick links */}
      <Card className="mt-5">
        <CardHeader
          title="Console shortcuts"
          description="Sections available to your role. Actions are permission-checked on every request."
          icon={Sparkles}
        />
        <div className="grid gap-2.5 border-t border-line px-5 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            canCustomers && { href: "/admin/customers", label: "Customers", desc: "Books, KYC & status", icon: Users },
            canMachines && { href: "/admin/machines", label: "Machines", desc: "Fleet catalog & pricing", icon: Cpu },
            canContracts && { href: "/admin/contracts", label: "Contracts", desc: "Terms & lifecycle", icon: Package },
            canOperations && { href: "/admin/operations", label: "Operations", desc: "Pool, capacity & uptime", icon: Gauge },
            canDeposits && { href: "/admin/deposits", label: "Deposits", desc: "Verify & reject", icon: Coins },
            canWithdrawals && { href: "/admin/withdrawals", label: "Withdrawals", desc: "Approve & record payouts", icon: Landmark },
            canFinance && { href: "/admin/reports", label: "Financial reports", desc: "Revenue & reconciliation", icon: CircleDollarSign },
            canSupport && { href: "/admin/support", label: "Support tickets", desc: "Reply & resolve", icon: Headset },
          ]
            .filter(Boolean)
            .map((item) => {
              const it = item as { href: string; label: string; desc: string; icon: typeof Users };
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className="group flex min-h-[64px] items-center gap-3 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 transition-colors hover:border-royal/40 hover:bg-white"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                    <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-ink">{it.label}</span>
                    <span className="block truncate text-[11.5px] text-muted-strong">{it.desc}</span>
                  </span>
                  <ArrowUpRight className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-strong transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-royal" />
                </Link>
              );
            })}
        </div>
      </Card>

      {/* Recent book transactions */}
      {canContracts && book.transactions.length > 0 && (
        <Card className="mt-5">
          <CardHeader
            title="Latest book transactions"
            description={`${compactUsd(book.transactions.reduce((s, t) => s + t.usdValue, 0))} total ledger value across ${book.transactions.length} entries.`}
            icon={CircleDollarSign}
            action={
              canFinance ? (
                <Link href="/admin/reports" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Reports <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
            }
          />
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[640px] text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                  <th className="px-5 py-2.5 font-semibold">Reference</th>
                  <th className="px-4 py-2.5 font-semibold">Customer</th>
                  <th className="px-4 py-2.5 font-semibold">Type</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...book.transactions]
                  .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
                  .slice(0, 6)
                  .map((t) => {
                    const c = db.profiles.find((p) => p.id === t.userId);
                    return (
                      <tr key={t.id} className="hover:bg-[#fafbfd]">
                        <td className="px-5 py-2.5 font-mono text-[12px] text-ink">{t.ref}</td>
                        <td className="px-4 py-2.5 text-ink">{c?.fullName ?? "Customer"}</td>
                        <td className="px-4 py-2.5 text-muted-strong">{TX_TYPE_LABEL[t.type]}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-ink num">{formatUsd(t.usdValue)}</td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="px-5 py-2.5 text-right text-muted-strong num">{formatDate(t.createdAt)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <RiskNote className="mt-5">
        Mining output figures across this console are illustrative estimates from contract records, not guarantees. Customer
        balances, deposits and withdrawals are scoped to your referral book. All administrative actions are written to the
        audit trail with your administrator identity.
      </RiskNote>
    </div>
  );
}
