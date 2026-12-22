import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Gauge,
  Globe,
  Server,
  Settings2,
  Wrench,
} from "lucide-react";

import { AreaChart } from "@/components/charts";
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Progress,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/demo/store";
import { getAdminBook, getSettings, machineUtilization, miningSeries, miningTotals } from "@/lib/repo";
import { cn, formatDate, formatDateTime, formatNumber, formatUsd, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Mining operations",
  description: "Fleet status, capacity utilization, pool configuration and mining output monitoring.",
};

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso));

export default async function AdminOperationsPage() {
  const admin = await requireAdmin("operations.view");
  const db = getDb();
  const settings = getSettings();
  const book = getAdminBook(admin);
  const machines = db.machines;
  const series = miningSeries(book.mining, 30);
  const totals = miningTotals(book.mining);
  const canMachines = can(admin, "machines.view");
  const canSettings = can(admin, "settings.view");

  const totalCap = machines.reduce((s, m) => s + m.totalCapacity, 0);
  const activeMachines = machines.filter((m) => m.status === "active");
  const maintenance = machines.filter((m) => m.status === "maintenance");
  const inactive = machines.filter((m) => m.status === "inactive");
  const fleetUsedPct = totalCap > 0 ? ((totalCap - machines.reduce((s, m) => s + m.availableCapacity, 0)) / totalCap) * 100 : 0;

  const liveContracts = db.contracts.filter((c) => c.status === "active");
  const liveByMachine = new Map<string, number>();
  for (const c of liveContracts) liveByMachine.set(c.machineId, (liveByMachine.get(c.machineId) ?? 0) + 1);

  const chartData = series.labels.map((k, i) => ({ label: shortDay(k), value: series.values[i] }));
  const enabledNetworks = settings.networks.filter((n) => n.enabled);
  const recentOps = db.activity
    .filter((e) => e.category === "admin" || e.category === "system" || e.category === "rental")
    .slice(0, 8);
  const maintenanceEvents = db.activity
    .filter((e) => /maintenance|machine|fleet|pool/i.test(`${e.action} ${e.description}`))
    .slice(0, 5);

  return (
    <div>
      <PageHeader
        eyebrow="Mining fleet"
        title="Operations"
        description="Fleet capacity, machine status, pool and worker configuration, and illustrative output across the contracts in your scope."
        actions={
          <>
            {canMachines && (
              <ButtonLink href="/admin/machines" variant="outline">
                <Cpu className="h-4 w-4" /> Machines
              </ButtonLink>
            )}
            {canSettings && (
              <ButtonLink href="/admin/settings" variant="gold">
                <Settings2 className="h-4 w-4" /> Pool settings
              </ButtonLink>
            )}
          </>
        }
      />

      {maintenance.length > 0 && (
        <Card className="mb-5 border-[#ecdcbd] bg-[#fbf7ef]">
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e6cd] text-[#8a5d12]">
                <Wrench className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="font-display text-[14.5px] font-bold text-ink">
                  {maintenance.length} machine{maintenance.length === 1 ? "" : "s"} in maintenance
                </p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-strong">
                  {maintenance.map((m) => m.name).join(", ")} — excluded from new rentals. Next scheduled window:{" "}
                  {settings.mining.maintenanceWindow}.
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active machines"
          value={activeMachines.length}
          hint={`${inactive.length} inactive · ${maintenance.length} maintenance`}
          icon={Cpu}
        />
        <StatCard
          label="Fleet utilization"
          value={`${fleetUsedPct.toFixed(1)}%`}
          hint={`${formatNumber(totalCap - machines.reduce((s, m) => s + m.availableCapacity, 0), 0)} of ${formatNumber(totalCap, 0)} TH/s-equivalent used`}
          icon={Gauge}
          tone="info"
        />
        <StatCard
          label="Active contracts, platform-wide"
          value={liveContracts.length}
          hint="All customers across every book"
          icon={Activity}
          tone="success"
        />
        <StatCard
          label="Output in your scope · 30d (est.)"
          value={formatUsd(totals.monthUsd)}
          hint={`${totals.byCoin.length} payout coin${totals.byCoin.length === 1 ? "" : "s"} · illustrative only`}
          icon={Activity}
          tone="gold"
        />
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Fleet status board"
          description="Capacity utilization and live contract load per machine, platform-wide."
          icon={Server}
          action={
            canMachines ? (
              <Link href="/admin/machines" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                Manage fleet <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : undefined
          }
        />
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[820px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                <th className="px-5 py-3 font-semibold">Machine</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Category / algorithm</th>
                <th className="px-4 py-3 font-semibold">Capacity utilization</th>
                <th className="px-4 py-3 text-right font-semibold">Available</th>
                <th className="px-4 py-3 text-right font-semibold">Live contracts</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {machines.map((m) => {
                const util = machineUtilization(m);
                const live = liveByMachine.get(m.id) ?? 0;
                return (
                  <tr key={m.id} className="hover:bg-[#fafbfd]">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">{m.name}</p>
                      <p className="font-mono text-[11px] text-muted-strong">{m.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{m.category}</p>
                      <p className="text-[11.5px] text-muted-strong">
                        {m.algorithm} · {m.cooling}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Progress value={util} tone={util > 90 ? "warning" : m.status === "maintenance" ? "warning" : "royal"} className="w-28" />
                        <span className="w-11 text-right font-semibold text-ink num">{util.toFixed(0)}%</span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-strong num">
                        {formatNumber(m.totalCapacity - m.availableCapacity, 2)} / {formatNumber(m.totalCapacity, 2)} {m.capacityUnit}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink num">
                      {formatNumber(m.availableCapacity, 2)} {m.capacityUnit}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink num">{live}</td>
                    <td className="px-5 py-3 text-right">
                      {canMachines ? (
                        <Link href={`/admin/machines/${m.id}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-semibold text-royal hover:bg-[#eef3f8] hover:text-navy">
                          Open <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="text-muted-strong">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Estimated output trend · 30 days"
            description="Illustrative daily USD value of mining records for customers in your scope."
            icon={Activity}
          />
          <div className="px-2 pb-2 sm:px-4">
            <AreaChart
              data={chartData}
              height={210}
              tone="royal"
              label="Illustrative daily mining output for scoped customers"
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

        <Card>
          <CardHeader title="Output by payout coin · 30 days" description="Estimated USD value of mining records by coin." icon={Activity} />
          <div className="border-t border-line px-5 py-4 sm:px-6">
            {totals.byCoin.length === 0 ? (
              <EmptyState icon={Activity} title="No output yet" description="Records appear here as contracts generate estimated output." className="py-8" />
            ) : (
              <ul className="space-y-3">
                {totals.byCoin.map((c, i) => {
                  const share = totals.allUsd > 0 ? (c.usd / totals.allUsd) * 100 : 0;
                  const tones = ["info", "gold", "success", "warning", "violet"] as const;
                  return (
                    <li key={c.coin}>
                      <div className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="flex items-center gap-2 font-semibold text-ink">
                          <Badge tone={tones[i % tones.length]}>{c.coin}</Badge>
                        </span>
                        <span className="font-semibold text-ink num">{formatUsd(c.usd)}</span>
                      </div>
                      <Progress value={share} tone={i === 0 ? "royal" : i === 1 ? "gold" : "success"} className="mt-1.5" />
                      <p className="mt-1 text-[11px] text-muted-strong num">{share.toFixed(1)}% of recorded output value</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Pool & worker configuration" description="Applied to new contract workers." icon={Server} />
          <dl className="space-y-3 border-t border-line px-5 py-4 text-[12.5px] sm:px-6">
            <div>
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Pool endpoint</dt>
              <dd className="mt-1 break-all font-mono text-[12px] font-semibold text-ink">{settings.mining.poolUrl}</dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Worker prefix</dt>
                <dd className="mt-1 font-mono text-[12px] font-semibold text-ink">{settings.mining.workerPrefix}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Payout frequency</dt>
                <dd className="mt-1 font-semibold text-ink">{settings.mining.payoutFrequency}</dd>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Discrepancy alert</dt>
                <dd className="mt-1 font-semibold text-ink num">{settings.mining.discrepancyThresholdPct}%</dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Maintenance window</dt>
                <dd className="mt-1 font-semibold text-ink">{settings.mining.maintenanceWindow}</dd>
              </div>
            </div>
          </dl>
          {canSettings && (
            <div className="border-t border-line px-5 py-3.5 sm:px-6">
              <Link href="/admin/settings" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                Edit in system settings <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Settlement networks" description={`${enabledNetworks.length} of ${settings.networks.length} networks enabled.`} icon={Globe} />
          <ul className="divide-y divide-line border-t border-line">
            {settings.networks.map((n) => (
              <li key={n.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-ink">
                    {n.coin} <span className="font-normal text-muted-strong">· {n.name}</span>
                  </p>
                  <p className="text-[11.5px] text-muted-strong num">
                    {n.minConfirmations} confirmations · min deposit {formatNumber(n.minDeposit, 4)} {n.coin === "USDT" || n.coin === "USDC" ? "" : n.coin}
                  </p>
                </div>
                <Badge tone={n.enabled ? "success" : "neutral"} dot>
                  {n.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Operations activity" description="Recent fleet, pool and system events." icon={Activity} />
          {recentOps.length === 0 ? (
            <EmptyState icon={Activity} title="No operations events" description="Fleet and system events appear here." className="py-8" />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {recentOps.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 px-5 py-3 sm:px-6">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{e.action}</p>
                    <p className="truncate text-[11.5px] text-muted-strong">{e.description}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-strong">
                      {e.actorName} · {formatDateTime(e.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={e.result} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {maintenanceEvents.length > 0 && (
        <Card className="mt-5">
          <CardHeader title="Maintenance & fleet notes" description="Events mentioning machines, maintenance or the pool." icon={Wrench} />
          <ul className="divide-y divide-line border-t border-line">
            {maintenanceEvents.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{e.action}</p>
                  <p className="truncate text-[12px] text-muted-strong">{e.description}</p>
                </div>
                <span className="shrink-0 text-[11.5px] text-muted-strong num">{timeAgo(e.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3.5 text-[12.5px] text-muted-strong">
        <CheckCircle2 className="h-4 w-4 text-[#16a36a]" />
        Pool endpoint and network configuration are platform settings applied at contract worker creation. Output figures are
        illustrative estimates and never guaranteed. Snapshot generated {formatDate(new Date())}.
        <Link href="/admin/contracts" className={cn("ml-auto inline-flex items-center gap-1 font-semibold text-royal hover:text-navy")}>
          Contracts <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
