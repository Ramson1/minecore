import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CircleDollarSign,
  Coins,
  Landmark,
  PieChart,
  Scale,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { AreaChart, BarChart, DonutChart } from "@/components/charts";
import { AdjustmentForm } from "@/components/forms/admin-forms";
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
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import type { CoinSymbol } from "@/lib/types";
import { COINS } from "@/lib/constants";
import {
  getAdminBook,
  getSettings,
  lastNDates,
  listAdmins,
  miningSeries,
  miningTotals,
} from "@/lib/repo";
import { cn, formatNumber, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Financial reports",
  description: "Revenue, deposits, withdrawals and estimated mining output scoped to your referral book.",
};

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

const monthLabel = (key: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));

const round2 = (n: number) => Math.round(n * 100) / 100;

const signedUsd = (n: number) => `${n < 0 ? "−" : n > 0 ? "+" : ""}${formatUsd(Math.abs(n), { cents: true })}`;

export default async function AdminReportsPage() {
  const admin = await requireAdmin("finance.view");
  const book = getAdminBook(admin);
  const settings = getSettings();
  const canAdjust = can(admin, "finance.adjust");

  /* ---------------------------------------------------------------- */
  /* 30-day series                                                     */
  /* ---------------------------------------------------------------- */

  const keys = lastNDates(30);
  const dayIndex = new Map(keys.map((k, i) => [k, i]));
  const depositDays = new Array(30).fill(0) as number[];
  const withdrawalDays = new Array(30).fill(0) as number[];
  const revenueDays = new Array(30).fill(0) as number[];

  for (const d of book.deposits) {
    if (d.status !== "confirmed") continue;
    const i = dayIndex.get(d.createdAt.slice(0, 10));
    if (i !== undefined) depositDays[i] += d.usdValue;
  }
  for (const w of book.withdrawals) {
    if (w.status !== "completed") continue;
    const i = dayIndex.get(w.createdAt.slice(0, 10));
    if (i !== undefined) withdrawalDays[i] += w.usdValue;
  }
  for (const t of book.transactions) {
    if (t.type !== "rental" || t.status !== "completed") continue;
    const i = dayIndex.get(t.createdAt.slice(0, 10));
    if (i !== undefined) revenueDays[i] += t.usdValue;
  }

  const series30 = miningSeries(book.mining, 30);
  const totals = miningTotals(book.mining);

  const depositChart = keys.map((k, i) => ({ label: shortDay(k), value: round2(depositDays[i]) }));
  const withdrawalChart = keys.map((k, i) => ({ label: shortDay(k), value: round2(withdrawalDays[i]) }));
  const revenueChart = keys.map((k, i) => ({ label: shortDay(k), value: round2(revenueDays[i]) }));

  /* ---------------------------------------------------------------- */
  /* Headline figures                                                  */
  /* ---------------------------------------------------------------- */

  const confirmedDeposits = book.deposits.filter((d) => d.status === "confirmed");
  const completedWithdrawals = book.withdrawals.filter((w) => w.status === "completed");
  const rentalTxs = book.transactions.filter((t) => t.type === "rental" && t.status === "completed");
  const adjustments = book.transactions.filter((t) => t.type === "adjustment");

  const depositsTotal = confirmedDeposits.reduce((s, d) => s + d.usdValue, 0);
  const withdrawalsTotal = completedWithdrawals.reduce((s, w) => s + w.usdValue, 0);
  const revenueTotal = rentalTxs.reduce((s, t) => s + t.usdValue, 0);
  const adjustmentsTotal = adjustments.reduce((s, t) => s + t.usdValue, 0);
  const netFlow = depositsTotal - withdrawalsTotal;
  const pendingPayouts = book.withdrawals
    .filter((w) => w.status === "pending" || w.status === "verification_required" || w.status === "processing")
    .reduce((s, w) => s + w.usdValue, 0);

  const deposits30 = depositDays.reduce((s, v) => s + v, 0);
  const withdrawals30 = withdrawalDays.reduce((s, v) => s + v, 0);
  const revenue30 = revenueDays.reduce((s, v) => s + v, 0);

  /* ---------------------------------------------------------------- */
  /* Coin breakdown                                                    */
  /* ---------------------------------------------------------------- */

  const depositByCoin = new Map<CoinSymbol, number>();
  for (const d of confirmedDeposits) {
    depositByCoin.set(d.asset, (depositByCoin.get(d.asset) ?? 0) + d.usdValue);
  }
  const withdrawalByCoin = new Map<CoinSymbol, number>();
  for (const w of completedWithdrawals) {
    withdrawalByCoin.set(w.asset, (withdrawalByCoin.get(w.asset) ?? 0) + w.usdValue);
  }
  const depositCoins = Array.from(depositByCoin.entries()).sort((a, b) => b[1] - a[1]);
  const withdrawalCoins = Array.from(withdrawalByCoin.entries()).sort((a, b) => b[1] - a[1]);

  const miningCoins = [...totals.byCoin].sort((a, b) => b.usd - a.usd);
  const miningSlices = miningCoins.slice(0, 7).map((c) => ({
    label: c.coin,
    value: round2(c.usd),
  }));

  /* ---------------------------------------------------------------- */
  /* Six-month summary                                                 */
  /* ---------------------------------------------------------------- */

  type MonthRow = {
    key: string;
    deposits: number;
    withdrawals: number;
    revenue: number;
    mining: number;
    adjustments: number;
  };
  const monthMap = new Map<string, MonthRow>();
  const rowFor = (iso: string) => {
    const key = iso.slice(0, 7);
    let row = monthMap.get(key);
    if (!row) {
      row = { key, deposits: 0, withdrawals: 0, revenue: 0, mining: 0, adjustments: 0 };
      monthMap.set(key, row);
    }
    return row;
  };
  for (const d of confirmedDeposits) rowFor(d.createdAt).deposits += d.usdValue;
  for (const w of completedWithdrawals) rowFor(w.createdAt).withdrawals += w.usdValue;
  for (const t of rentalTxs) rowFor(t.createdAt).revenue += t.usdValue;
  for (const t of adjustments) rowFor(t.createdAt).adjustments += t.usdValue;
  for (const r of book.mining) rowFor(r.date).mining += r.usdValue;

  const months = Array.from(monthMap.values())
    .sort((a, b) => (a.key < b.key ? 1 : -1))
    .slice(0, 6);
  const monthsTotal = months.reduce(
    (acc, m) => ({
      deposits: acc.deposits + m.deposits,
      withdrawals: acc.withdrawals + m.withdrawals,
      revenue: acc.revenue + m.revenue,
      mining: acc.mining + m.mining,
      adjustments: acc.adjustments + m.adjustments,
    }),
    { deposits: 0, withdrawals: 0, revenue: 0, mining: 0, adjustments: 0 },
  );

  /* ---------------------------------------------------------------- */
  /* Team book ranking (super admin sees every book)                   */
  /* ---------------------------------------------------------------- */

  const isSuper = admin.role === "super_admin";
  const admins = isSuper ? listAdmins().filter((a) => a.status === "active") : [];
  const bookRows = isSuper ? admins : [];

  const customersForAdjust = book.customers.map((c) => ({ id: c.id, name: c.fullName }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Financial reports"
        description={
          isSuper
            ? "Platform-wide revenue, customer flows and estimated mining output across every referral book."
            : `Revenue, customer flows and estimated mining output for your referral book (${admin.referralCode ?? "—"}).`
        }
        actions={
          <>
            <ButtonLink href="/admin/deposits" variant="outline" size="sm">
              <Coins className="h-4 w-4" /> Deposits
            </ButtonLink>
            <ButtonLink href="/admin/withdrawals" variant="outline" size="sm">
              <Landmark className="h-4 w-4" /> Withdrawals
            </ButtonLink>
          </>
        }
      />

      {settings.maintenanceMode && (
        <Alert tone="warning" title="Maintenance mode is on">
          Reports reflect the current demo ledger. Customer-facing actions are paused while maintenance mode is enabled.
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Confirmed deposits"
          value={formatUsd(depositsTotal, { cents: false })}
          icon={Coins}
          tone="gold"
          hint={`${formatUsd(deposits30, { cents: false })} in the last 30 days · ${confirmedDeposits.length} deposits`}
        />
        <StatCard
          label="Withdrawals paid"
          value={formatUsd(withdrawalsTotal, { cents: false })}
          icon={Landmark}
          tone="info"
          hint={`${formatUsd(withdrawals30, { cents: false })} in the last 30 days · ${completedWithdrawals.length} payouts`}
        />
        <StatCard
          label="Rental revenue"
          value={formatUsd(revenueTotal, { cents: false })}
          icon={CircleDollarSign}
          tone="success"
          hint={`${formatUsd(revenue30, { cents: false })} collected in the last 30 days`}
        />
        <StatCard
          label="Net customer flow"
          value={formatUsd(netFlow, { cents: false })}
          icon={Scale}
          tone={netFlow >= 0 ? "default" : "warning"}
          hint={`${formatUsd(pendingPayouts, { cents: false })} in withdrawals still pending or processing`}
        />
        <StatCard
          label="Est. mining output (all time)"
          value={formatUsd(totals.allUsd, { cents: false })}
          icon={TrendingUp}
          tone="default"
          hint={`${formatUsd(series30.total, { cents: false })} estimated over the last 30 days`}
        />
        <StatCard
          label="Manual adjustments"
          value={signedUsd(adjustmentsTotal)}
          icon={Wallet}
          tone="warning"
          hint={`${adjustments.length} wallet adjustment${adjustments.length === 1 ? "" : "s"} posted`}
        />
      </div>

      <RiskNote>
        Mining output figures are illustrative estimates derived from simulated fleet performance, not guaranteed
        returns. Rental revenue reflects amounts collected from contracts in your book. Read the{" "}
        <Link href="/legal/mining-risk-disclosure" className="underline underline-offset-2 hover:no-underline">
          Mining Risk Disclosure
        </Link>
        .
      </RiskNote>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            icon={Coins}
            title="Confirmed deposits — last 30 days"
            description="Crypto and bank deposits cleared in the period."
            action={<Badge tone="gold">{formatUsd(deposits30, { cents: false })}</Badge>}
          />
          <div className="px-5 pb-5 sm:px-6">
            <AreaChart data={depositChart} tone="royal" label="Confirmed deposits over the last 30 days" />
          </div>
        </Card>
        <Card>
          <CardHeader
            icon={Landmark}
            title="Withdrawals paid — last 30 days"
            description="Completed customer payouts in the period."
            action={<Badge tone="info">{formatUsd(withdrawals30, { cents: false })}</Badge>}
          />
          <div className="px-5 pb-5 sm:px-6">
            <AreaChart data={withdrawalChart} tone="gold" label="Completed withdrawals over the last 30 days" />
          </div>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader
            icon={BarChart3}
            title="Rental revenue — last 30 days"
            description="Completed rental charges collected from customers in your book."
            action={<Badge tone="success">{formatUsd(revenue30, { cents: false })}</Badge>}
          />
          <div className="px-5 pb-5 sm:px-6">
            <BarChart data={revenueChart} tone="success" label="Rental revenue over the last 30 days" height={190} />
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader
            icon={PieChart}
            title="Estimated mining output by coin"
            description="Illustrative output value across all contracts in your book."
          />
          <div className="px-5 pb-5 sm:px-6">
            {miningSlices.length === 0 ? (
              <EmptyState icon={PieChart} title="No mining records yet" description="Mining estimates appear once a contract is active." />
            ) : (
              <DonutChart
                slices={miningSlices}
                centerLabel="Est. output"
                centerValue={formatUsd(totals.allUsd, { cents: false, compact: true })}
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={Coins}
            title="Deposits & withdrawals by asset"
            description="Settled volume split by coin."
          />
          <div className="overflow-x-auto">
            {depositCoins.length === 0 && withdrawalCoins.length === 0 ? (
              <EmptyState icon={Coins} title="No settled flows yet" description="Confirmed deposits and completed payouts will appear here." />
            ) : (
              <table className="w-full min-w-[360px] text-left text-[13px]">
                <thead>
                  <tr className="border-y border-line bg-[#fafbfd] text-[11.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Asset</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Deposits</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Withdrawals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {Array.from(new Set([...depositCoins.map((c) => c[0]), ...withdrawalCoins.map((c) => c[0])]))
                    .sort()
                    .map((coin) => {
                      const dep = depositByCoin.get(coin) ?? 0;
                      const wd = withdrawalByCoin.get(coin) ?? 0;
                      return (
                        <tr key={coin} className="hover:bg-[#fafbfd]">
                          <td className="px-5 py-2.5">
                            <span className="flex items-center gap-2">
                              <span className="font-semibold text-ink">{coin}</span>
                              <span className="text-[11.5px] text-muted-strong">{COINS[coin].name}</span>
                            </span>
                          </td>
                          <td className="num px-4 py-2.5 text-right tabular-nums text-ink">
                            {dep > 0 ? formatUsd(dep, { cents: false }) : "—"}
                          </td>
                          <td className="num px-5 py-2.5 text-right tabular-nums text-muted-strong">
                            {wd > 0 ? formatUsd(wd, { cents: false }) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          icon={BarChart3}
          title="Six-month summary"
          description="Deposits, payouts, rental revenue, estimated mining output and manual adjustments by month."
        />
        <div className="overflow-x-auto">
          {months.length === 0 ? (
            <EmptyState icon={BarChart3} title="No ledger activity yet" description="Monthly totals will build as your book transacts." />
          ) : (
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead>
                <tr className="border-y border-line bg-[#fafbfd] text-[11.5px] uppercase tracking-[0.08em] text-muted-strong">
                  <th className="px-5 py-2.5 font-semibold">Month</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Deposits</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Withdrawals</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Rental revenue</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Est. mining output</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Adjustments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {months.map((m) => (
                  <tr key={m.key} className="hover:bg-[#fafbfd]">
                    <td className="px-5 py-3 font-semibold text-ink">{monthLabel(m.key)}</td>
                    <td className="num px-4 py-3 text-right tabular-nums text-ink">{formatUsd(m.deposits, { cents: false })}</td>
                    <td className="num px-4 py-3 text-right tabular-nums text-muted-strong">
                      {formatUsd(m.withdrawals, { cents: false })}
                    </td>
                    <td className="num px-4 py-3 text-right tabular-nums text-ink">{formatUsd(m.revenue, { cents: false })}</td>
                    <td className="num px-4 py-3 text-right tabular-nums text-muted-strong">
                      {formatUsd(m.mining, { cents: false })}
                    </td>
                    <td
                      className={cn(
                        "num px-5 py-3 text-right tabular-nums",
                        m.adjustments === 0 ? "text-muted-strong" : "font-semibold text-ink",
                      )}
                    >
                      {m.adjustments === 0 ? "—" : signedUsd(m.adjustments)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-line bg-[#f7f9fc] text-[13px] font-semibold text-ink">
                  <td className="px-5 py-3">Last {months.length} month{months.length === 1 ? "" : "s"}</td>
                  <td className="num px-4 py-3 text-right tabular-nums">{formatUsd(monthsTotal.deposits, { cents: false })}</td>
                  <td className="num px-4 py-3 text-right tabular-nums">{formatUsd(monthsTotal.withdrawals, { cents: false })}</td>
                  <td className="num px-4 py-3 text-right tabular-nums">{formatUsd(monthsTotal.revenue, { cents: false })}</td>
                  <td className="num px-4 py-3 text-right tabular-nums">{formatUsd(monthsTotal.mining, { cents: false })}</td>
                  <td className="num px-5 py-3 text-right tabular-nums">
                    {monthsTotal.adjustments === 0 ? "—" : signedUsd(monthsTotal.adjustments)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </Card>

      {isSuper && (
        <Card>
          <CardHeader
            icon={TrendingUp}
            title="Platform-wide totals"
            description="Whole-ledger view available only to the super admin account."
            action={
              <ButtonLink href="/admin/activity" variant="outline" size="sm">
                Activity logs <ArrowRight className="h-3.5 w-3.5" />
              </ButtonLink>
            }
          />
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
            <div className="rounded-xl border border-line bg-[#fafbfd] p-4">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Active admins</p>
              <p className="num mt-1 font-display text-[20px] font-extrabold text-ink">{formatNumber(bookRows.length)}</p>
            </div>
            <div className="rounded-xl border border-line bg-[#fafbfd] p-4">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Customers in scope</p>
              <p className="num mt-1 font-display text-[20px] font-extrabold text-ink">{formatNumber(book.customers.length)}</p>
            </div>
            <div className="rounded-xl border border-line bg-[#fafbfd] p-4">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Contract value</p>
              <p className="num mt-1 font-display text-[20px] font-extrabold text-ink">
                {formatUsd(
                  book.contracts.filter((c) => c.status !== "cancelled" && c.status !== "pending").reduce((s, c) => s + c.totalCost, 0),
                  { cents: false },
                )}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-[#fafbfd] p-4">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Est. mining (30d)</p>
              <p className="num mt-1 font-display text-[20px] font-extrabold text-ink">
                {formatUsd(series30.total, { cents: false })}
              </p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          icon={CircleDollarSign}
          title="Post a manual adjustment"
          description="Credits or debits a customer's USD wallet balance. Every adjustment is logged to the audit trail with its reason."
          action={!canAdjust ? <Badge tone="neutral">Read only</Badge> : undefined}
        />
        <div className="px-5 pb-5 sm:px-6">
          {canAdjust ? (
            customersForAdjust.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="No customers in your book yet"
                description="Adjustments can be posted once a customer registers under your referral code."
              />
            ) : (
              <AdjustmentForm customers={customersForAdjust} />
            )
          ) : (
            <Alert tone="neutral" title="Adjustment posting requires finance.adjust">
              Your role can view financial reports but cannot post manual wallet adjustments. Ask a super admin or
              finance admin to make the change.
            </Alert>
          )}
        </div>
      </Card>
    </div>
  );
}
