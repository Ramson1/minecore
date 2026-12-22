import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  CalendarRange,
  Coins,
  Cpu,
  Gauge,
  PieChart,
  TrendingUp,
} from "lucide-react";

import { AreaChart, BarChart, DonutChart } from "@/components/charts";
import {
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
import { COINS } from "@/lib/constants";
import { contractProgress, listContractsByUser, listMiningByUser, miningSeries, miningTotals } from "@/lib/repo";
import { formatCoin, formatDate, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Mining performance",
  description: "Illustrative mining output across your active and completed contracts.",
};

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

type SP = Promise<{ range?: string }>;

export const instant = false;

export default async function PerformancePage({ searchParams }: { searchParams: SP }) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const range = sp.range === "7" || sp.range === "90" ? Number(sp.range) : 30;

  const contracts = listContractsByUser(user.id);
  const records = listMiningByUser(user.id);
  const series = miningSeries(records, range);
  const totals = miningTotals(records);
  const coinCount = new Set(records.map((r) => r.coin)).size;
  const active = contracts.filter((c) => c.status === "active");

  const chartData = series.labels.map((label, i) => ({ label: shortDay(label), value: series.values[i] }));
  const rangeTotal = series.values.reduce((s, v) => s + v, 0);
  const bestDay = series.values.reduce((best, v, i) => (v > series.values[best] ? i : best), 0);

  const coinRows = totals.byCoin.map((c) => ({
    ...c,
    meta: COINS[c.coin],
    share: totals.allUsd > 0 ? (c.usd / totals.allUsd) * 100 : 0,
  }));

  const donutSlices = coinRows.map((c) => ({ label: c.coin, value: c.usd }));
  const contractBars = contracts
    .filter((c) => c.accumulatedUsd > 0)
    .sort((a, b) => b.accumulatedUsd - a.accumulatedUsd)
    .slice(0, 6)
    .map((c) => ({ label: c.machineName.length > 12 ? `${c.machineName.slice(0, 11)}…` : c.machineName, value: c.accumulatedUsd }));

  return (
    <div>
      <PageHeader
        eyebrow="Mining performance"
        title="Estimated output report"
        description="Track the illustrative output attributed to your rented capacity. Figures are estimated from machine specifications, reference coin prices and current network conditions — they are not guarantees."
        actions={
          <>
            <ButtonLink href="/dashboard/machines" variant="gold">
              <Cpu className="h-4 w-4" /> Add mining power
            </ButtonLink>
            <ButtonLink href="/dashboard/contracts" variant="outline">
              <Gauge className="h-4 w-4" /> My contracts
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today · est."
          value={formatUsd(totals.todayUsd)}
          hint="Attributed to all contracts"
          icon={Activity}
          tone="info"
        />
        <StatCard
          label="Last 7 days · est."
          value={formatUsd(totals.weekUsd)}
          hint={`${records.filter((r) => series.labels.slice(-7).includes(r.date.slice(0, 10))).length} daily records`}
          icon={CalendarRange}
          tone="default"
        />
        <StatCard
          label="Last 30 days · est."
          value={formatUsd(totals.monthUsd)}
          hint={
            totals.prevMonthUsd > 0
              ? `${totals.monthDeltaPct >= 0 ? "+" : ""}${totals.monthDeltaPct.toFixed(1)}% vs prior 30 days`
              : "Illustrative estimates only"
          }
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="All time · est."
          value={formatUsd(totals.allUsd)}
          hint={`${records.length} daily records across ${coinCount} asset${coinCount === 1 ? "" : "s"}`}
          icon={Coins}
          tone="gold"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <Card>
          <CardHeader
            title="Daily estimated output"
            description={`Illustrative USD value credited to your contracts over the last ${range} days.`}
            icon={BarChart3}
            action={
              <Link href="/legal/mining-risk-disclosure" className="text-[12px] font-semibold text-royal hover:text-navy">
                Risk disclosure
              </Link>
            }
          />
          <div className="px-3 pb-2 sm:px-4">
            <AreaChart
              data={chartData}
              height={240}
              tone="royal"
              label={`Estimated daily mining output over the last ${range} days`}
              emptyLabel="No estimated output recorded in this window yet."
            />
          </div>
          <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
            {[
              { k: "Period total · est.", v: formatUsd(rangeTotal) },
              { k: "Daily average · est.", v: formatUsd(series.values.length ? rangeTotal / series.values.length : 0) },
              { k: "Best day · est.", v: formatUsd(series.values[bestDay] ?? 0) },
              { k: "Peak date", v: series.values.some((v) => v > 0) ? shortDay(series.labels[bestDay]) : "—" },
            ].map((s) => (
              <div key={s.k} className="bg-white px-4 py-3.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">{s.k}</p>
                <p className="mt-1 text-[14px] font-bold text-ink num">{s.v}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Output by asset"
            description="Share of estimated all-time output value."
            icon={PieChart}
          />
          <div className="border-t border-line px-5 py-5">
            {coinRows.length === 0 ? (
              <EmptyState
                icon={Coins}
                title="No output yet"
                description="Once a contract is active, estimated output is attributed here by asset."
                className="py-6"
              />
            ) : (
              <>
                <DonutChart
                  slices={donutSlices}
                  size={156}
                  centerValue={formatUsd(totals.allUsd, { compact: true })}
                  centerLabel="All-time est."
                />
                <ul className="mt-5 divide-y divide-line border-t border-line">
                  {coinRows.map((c) => (
                    <li key={c.coin} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                          style={{ backgroundColor: c.meta.color }}
                          aria-hidden="true"
                        >
                          {c.meta.glyph}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink">{c.coin}</span>
                          <span className="block truncate text-[11px] text-muted-strong">{c.meta.name}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-bold text-ink num">{formatUsd(c.usd)}</span>
                        <span className="block text-[11px] text-muted-strong num">{c.share.toFixed(1)}%</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <Card>
          <CardHeader
            title="Contract performance"
            description="Estimated accumulated output per contract, all time."
            icon={Cpu}
            action={
              <Link href="/dashboard/contracts" className="text-[12.5px] font-semibold text-royal hover:text-navy">
                All contracts
              </Link>
            }
          />
          {contracts.length === 0 ? (
            <EmptyState
              icon={Cpu}
              title="No contracts yet"
              description="Rent mining capacity to start tracking illustrative output per contract."
              action={
                <ButtonLink href="/dashboard/machines" variant="primary" size="sm">
                  Browse machines
                </ButtonLink>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full min-w-[640px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-4 py-2.5 font-semibold sm:px-5">Contract</th>
                      <th className="px-4 py-2.5 font-semibold">Asset</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Accumulated · est.</th>
                      <th className="px-4 py-2.5 text-right font-semibold">USD value · est.</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 text-right font-semibold sm:pr-5">Term</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {contracts.map((c) => {
                      const pct = Math.round(contractProgress(c));
                      return (
                        <tr key={c.id} className="align-middle">
                          <td className="px-4 py-3 sm:px-5">
                            <Link href={`/dashboard/contracts/${c.id}`} className="font-semibold text-ink hover:text-royal">
                              {c.machineName}
                            </Link>
                            <p className="mt-0.5 font-mono text-[11px] text-muted-strong">{c.code}</p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="gold">{c.coin}</Badge>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-ink num">
                            {formatCoin(c.accumulatedCoin, c.coin)}
                          </td>
                          <td className="px-4 py-3 text-right text-ink num">{formatUsd(c.accumulatedUsd)}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="px-4 py-3 sm:pr-5">
                            <div className="ml-auto w-24">
                              <Progress value={pct} tone="royal" />
                              <p className="mt-1 text-right text-[11px] text-muted-strong num">{pct}%</p>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted-strong">
                {active.length} active · {contracts.length - active.length} other contracts · values use reference coin
                prices and are illustrative only.
              </p>
            </>
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Output by contract"
              description="Top contracts by estimated all-time output value."
              icon={BarChart3}
            />
            <div className="border-t border-line px-5 pb-5 pt-6">
              <BarChart
                data={contractBars}
                height={180}
                tone="gold"
                format="usdCompact"
                label="Estimated output by contract"
                emptyLabel="No contract output recorded yet."
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-[15.5px] font-bold text-ink">Understanding your figures</h2>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-muted-strong">
              <li>• Estimated output is attributed daily per contract using machine specifications and reference prices.</li>
              <li>• Network difficulty, coin price, pool luck and downtime shift actual results up or down.</li>
              <li>• Accumulated figures are illustrative and do not form a promise of future payouts.</li>
              <li>• Wallet balances are the authoritative record of credited funds.</li>
            </ul>
            <p className="mt-3 text-[11.5px] text-muted-strong">Last updated {formatDate(new Date())}.</p>
          </Card>
        </div>
      </div>

      <RiskNote className="mt-5">
        Mining outputs are variable and not guaranteed. Figures on this page are illustrative estimates and may be lower
        than shown, including zero. Read the{" "}
        <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
          Mining Risk Disclosure
        </Link>{" "}
        before making rental decisions.
      </RiskNote>
    </div>
  );
}
