import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CircleDollarSign,
  Cpu,
  LifeBuoy,
  Package,
  Plus,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { AreaChart } from "@/components/charts";
import { MobileDashboard } from "@/components/customer/mobile-dashboard";
import {
  Alert,
  Avatar,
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
import { requireCustomer } from "@/lib/auth";
import { TX_TYPE_LABEL } from "@/lib/constants";
import {
  assetBalance,
  contractProgress,
  getCustomerOverview,
  getSettings,
  listNotificationsForUser,
  miningSeries,
  miningTotals,
} from "@/lib/repo";
import { daysLeft, formatCoin, formatDate, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Overview",
  description: "Your MineCore contracts, mining performance and wallet at a glance.",
};

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

export default async function DashboardPage() {
  const user = await requireCustomer();
  const overview = getCustomerOverview(user);
  const settings = getSettings();
  const series = miningSeries(overview.mining, 30);
  const totals = miningTotals(overview.mining);
  const usd = assetBalance(user.id, "USD");
  const notifications = listNotificationsForUser(user.id);
  const unread = notifications.filter((n) => !n.read).length;
  const activeContracts = overview.contracts.filter((c) => c.status === "active");
  const nextEnding = [...activeContracts].sort((a, b) => a.endDate.localeCompare(b.endDate))[0];
  const recentTx = overview.transactions.slice(0, 5);

  const chartData = series.labels.map((label, i) => ({ label: shortDay(label), value: series.values[i] }));
  const firstName = user.fullName.split(" ")[0];

  const latestTxRaw = recentTx[0];
  let latest: { description: string; signedUsd: string; positive: boolean } | null = null;
  if (latestTxRaw) {
    const negative =
      latestTxRaw.type === "withdrawal" ||
      latestTxRaw.type === "rental" ||
      (latestTxRaw.type === "adjustment" && latestTxRaw.amount < 0);
    const amountText =
      latestTxRaw.coin === "USD"
        ? formatUsd(Math.abs(latestTxRaw.amount))
        : formatCoin(Math.abs(latestTxRaw.amount), latestTxRaw.coin);
    latest = {
      description: latestTxRaw.description,
      signedUsd: `${negative ? "−" : "+"}${amountText}`,
      positive: !negative,
    };
  }

  const featuredContract = nextEnding
    ? {
        id: nextEnding.id,
        machineName: nextEnding.machineName,
        code: nextEnding.code,
        daysLeft: daysLeft(nextEnding.endDate),
        progressPct: Math.round(contractProgress(nextEnding)),
      }
    : null;

  const alerts = (
    <>
      {user.status === "suspended" && (
        <Alert tone="error" icon={AlertTriangle} title="Account suspended" className="mb-5">
          Your account is suspended. Deposits, rentals and withdrawals are unavailable. Contact support to request a
          review.
        </Alert>
      )}
      {user.status === "restricted" && (
        <Alert tone="warning" icon={AlertTriangle} title="Account restricted" className="mb-5">
          Some actions such as withdrawals are unavailable while your account is under review. Contact support for
          updates.
        </Alert>
      )}
      {user.kycStatus !== "verified" && user.status === "active" && (
        <Alert tone="info" icon={ShieldCheck} title="Identity verification pending" className="mb-5">
          You can deposit and rent capacity now. Withdrawals open once your identity verification is approved by our
          compliance team.
        </Alert>
      )}
    </>
  );

  return (
    <div>
      <MobileDashboard
        firstName={firstName}
        fullName={user.fullName}
        avatarTone={user.avatarTone}
        availableUsd={usd.available}
        lockedUsd={overview.wallet.lockedUsd}
        totalUsd={overview.wallet.totalUsd}
        todayUsd={totals.todayUsd}
        activeContracts={overview.activeContracts}
        unread={unread}
        latest={latest}
        featuredContract={featuredContract}
        alerts={
          user.status === "active" && user.kycStatus === "verified" ? null : alerts
        }
      />

      <div className="hidden lg:block">
      <PageHeader
        eyebrow={`${formatDate(new Date())} · Customer workspace`}
        title={`Welcome back, ${firstName}`}
        description={
          overview.activeContracts > 0
            ? `You have ${overview.activeContracts} active contract${overview.activeContracts === 1 ? "" : "s"} generating estimated output. Here is how your mining power is performing.`
            : "Your workspace is ready. Fund your wallet and rent mining capacity to start your first contract."
        }
        actions={
          <>
            <ButtonLink href="/dashboard/deposit" variant="outline">
              <Plus className="h-4 w-4" /> Deposit
            </ButtonLink>
            <ButtonLink href="/dashboard/machines" variant="gold">
              <Cpu className="h-4 w-4" /> Rent capacity
            </ButtonLink>
          </>
        }
      />

      {alerts}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Wallet value"
          value={formatUsd(overview.wallet.totalUsd)}
          hint={`${formatUsd(usd.available)} available · ${formatUsd(overview.wallet.lockedUsd)} reserved`}
          icon={Wallet}
          tone="gold"
          href="/dashboard/wallet"
        />
        <StatCard
          label="Active contracts"
          value={overview.activeContracts}
          hint={
            nextEnding
              ? `Next ends ${formatDate(nextEnding.endDate)} · ${daysLeft(nextEnding.endDate)} days left`
              : "No active contracts yet"
          }
          icon={Package}
          tone="default"
          href="/dashboard/contracts"
        />
        <StatCard
          label="Est. mined output · 30d"
          value={formatUsd(totals.monthUsd)}
          hint={
            totals.prevMonthUsd > 0
              ? `Illustrative · ${totals.monthDeltaPct >= 0 ? "+" : ""}${totals.monthDeltaPct.toFixed(1)}% vs prior 30 days`
              : "Illustrative estimates, not guaranteed"
          }
          icon={TrendingUp}
          tone="success"
          href="/dashboard/performance"
        />
        <StatCard
          label="Total rented"
          value={formatUsd(overview.totalRented)}
          hint={`${overview.contracts.length} contract${overview.contracts.length === 1 ? "" : "s"} since joining`}
          icon={CircleDollarSign}
          tone="info"
          href="/dashboard/transactions"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Performance chart */}
        <Card className="flex flex-col">
          <CardHeader
            title="Estimated mining output"
            description="Illustrative daily output value credited to your contracts over the last 30 days."
            icon={Activity}
            action={
              <Link href="/dashboard/performance" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                Full report <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="px-3 pb-2 sm:px-4">
            <AreaChart data={chartData} label="Daily estimated mining output over 30 days" height={220} tone="royal" />
          </div>
          <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
            {[
              { k: "Today", v: formatUsd(totals.todayUsd) },
              { k: "Last 7 days", v: formatUsd(totals.weekUsd) },
              { k: "All time (est.)", v: formatUsd(totals.allUsd) },
            ].map((s) => (
              <div key={s.k} className="bg-white px-4 py-3.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">{s.k}</p>
                <p className="mt-1 font-display text-[17px] font-extrabold text-ink num">{s.v}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Active contracts */}
        <Card className="flex flex-col">
          <CardHeader
            title="Active contracts"
            description={overview.activeContracts > 0 ? "Live mining power assigned to you." : "Nothing running yet."}
            icon={Cpu}
            action={
              <Link href="/dashboard/contracts" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {activeContracts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-5 pb-6">
              <EmptyState
                icon={Cpu}
                title="No active contracts"
                description="Rent capacity from an active machine to start earning illustrative mining output."
                action={
                  <ButtonLink href="/dashboard/machines" variant="primary" size="sm">
                    Browse machines <ArrowUpRight className="h-3.5 w-3.5" />
                  </ButtonLink>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {activeContracts.slice(0, 3).map((c) => {
                const pct = Math.round(contractProgress(c));
                return (
                  <li key={c.id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/dashboard/contracts/${c.id}`} className="block truncate text-[13.5px] font-bold text-ink hover:text-royal">
                          {c.machineName}
                        </Link>
                        <p className="mt-0.5 text-[11.5px] text-muted-strong num">
                          {c.code} · {c.capacity} {c.capacityUnit} · {c.durationDays} days
                        </p>
                      </div>
                      <Badge tone="gold">{c.coin}</Badge>
                    </div>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11.5px] text-muted-strong">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" /> {daysLeft(c.endDate)} days left
                        </span>
                        <span className="font-semibold text-ink num">{pct}%</span>
                      </div>
                      <Progress value={pct} className="mt-1.5" />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[12px]">
                      <span className="text-muted-strong">Accumulated (est.)</span>
                      <span className="font-semibold text-ink num">
                        {formatCoin(c.accumulatedCoin, c.coin)} <span className="text-muted-strong">· {formatUsd(c.accumulatedUsd)}</span>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Recent transactions */}
        <Card>
          <CardHeader
            title="Recent transactions"
            description="Deposits, rentals, mining rewards and withdrawals."
            icon={CircleDollarSign}
            action={
              <Link href="/dashboard/transactions" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {recentTx.length === 0 ? (
            <EmptyState
              icon={CircleDollarSign}
              title="No transactions yet"
              description="Your deposits, rental payments and mining rewards will appear here."
            />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {recentTx.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-[11px] font-bold text-royal num">
                    {t.coin === "USD" ? "$" : t.coin.slice(0, 2)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">{t.description}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted-strong">
                      {TX_TYPE_LABEL[t.type]} · {formatDate(t.createdAt)} · {t.ref}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[13px] font-bold text-ink num">
                      {t.type === "withdrawal" || t.type === "rental" || (t.type === "adjustment" && t.amount < 0) ? "−" : "+"}
                      {t.coin === "USD" ? formatUsd(Math.abs(t.amount)) : formatCoin(Math.abs(t.amount), t.coin)}
                    </p>
                    <div className="mt-0.5 flex justify-end">
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Right rail: admin, quick links, notifications */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={overview.admin?.fullName ?? "MineCore Support"} tone={overview.admin?.avatarTone ?? 1} size="lg" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8b683e]">Your administrator</p>
                <p className="truncate font-display text-[15.5px] font-bold text-ink">{overview.admin?.fullName ?? "MineCore team"}</p>
                <p className="truncate text-[12px] text-muted-strong">{overview.admin?.email ?? settings.supportEmail}</p>
              </div>
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted-strong">
              Your account is registered under this administrator&apos;s referral book. They and MineCore&apos;s root
              administrator can view your account for support and compliance.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/dashboard/support" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#cfd8e3] bg-white px-3 text-[12.5px] font-semibold text-ink transition-colors hover:border-royal hover:text-royal">
                <LifeBuoy className="h-3.5 w-3.5" /> Get support
              </Link>
              <Link href="/dashboard/profile" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#cfd8e3] bg-white px-3 text-[12.5px] font-semibold text-ink transition-colors hover:border-royal hover:text-royal">
                <ShieldCheck className="h-3.5 w-3.5" /> Account settings
              </Link>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Notifications"
              description={unread > 0 ? `${unread} unread update${unread === 1 ? "" : "s"}` : "You're all caught up."}
              icon={Activity}
              action={
                <Link href="/dashboard/notifications" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  View <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            {notifications.length === 0 ? (
              <p className="border-t border-line px-5 py-5 text-[13px] text-muted-strong">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {notifications.slice(0, 3).map((n) => (
                  <li key={n.id} className="flex items-start gap-2.5 px-5 py-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-[#d7dee7]" : "bg-[#b58a4a]"}`} />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-ink">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-muted-strong">{n.body}</p>
                      <p className="mt-1 text-[11px] text-muted-strong">{formatDate(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <RiskNote className="mt-5">
        All output figures are illustrative estimates based on current network conditions and reference coin prices.
        Mining output is variable and not guaranteed; you may receive less than projected. See the{" "}
        <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
          Mining Risk Disclosure
        </Link>
        .
      </RiskNote>
      </div>
    </div>
  );
}
