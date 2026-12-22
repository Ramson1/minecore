import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Cpu, Gauge, Package } from "lucide-react";

import { MachineForm } from "@/components/forms/admin-forms";
import { HardwarePhoto } from "@/components/visual/photo";
import {
  Badge,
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
import { getMachine, machineUtilization } from "@/lib/repo";
import { formatDate, formatNumber, formatPower, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Machine details",
  description: "Review a MineCore fleet machine's specifications, capacity, pricing and storefront status, and edit it with machines.manage.",
};

export default async function AdminMachineEditPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("machines.view");
  const { id } = await params;
  const machine = getMachine(id);
  if (!machine) notFound();
  const canManage = can(admin, "machines.manage");

  const db = getDb();
  const contracts = db.contracts.filter((c) => c.machineId === machine.id);
  const live = contracts.filter((c) => c.status === "active" || c.status === "pending");
  const util = machineUtilization(machine);
  const showOperations = can(admin, "operations.view");

  return (
    <div>
      <Link
        href="/admin/machines"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to machines
      </Link>

      <PageHeader
        eyebrow="Mining fleet"
        title={machine.name}
        description={`Listing ${machine.slug} · ${machine.series} · last updated record for ${machine.category}.`}
        actions={
          <>
            <StatusBadge status={machine.status} />
            {machine.featured && <Badge tone="gold">Featured</Badge>}
          </>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Capacity available"
          value={`${formatNumber(machine.availableCapacity, 2)} ${machine.capacityUnit}`}
          hint={`of ${formatNumber(machine.totalCapacity, 2)} ${machine.capacityUnit} total · ${util.toFixed(1)}% used`}
          icon={Gauge}
          tone="info"
        />
        <StatCard
          label="Rental price"
          value={`${formatUsd(machine.pricePerUnitDay)} / ${machine.capacityUnit}/day`}
          hint={`Durations ${machine.minDays}–${machine.maxDays} days`}
          icon={Cpu}
          tone="gold"
        />
        <StatCard
          label="Live contracts"
          value={live.length}
          hint={`${contracts.length} total contract${contracts.length === 1 ? "" : "s"} on this machine`}
          icon={Package}
        />
        <StatCard
          label="Estimated output"
          value={`${formatNumber(machine.estDailyPerUnitCoin, 8)} ${machine.coin}`}
          hint={`Per ${machine.capacityUnit}/day · illustrative only`}
          icon={Cpu}
          tone="success"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr] lg:items-start">
        <Card>
          <CardHeader
            title={canManage ? "Edit machine configuration" : "Machine configuration"}
            description={
              canManage
                ? "Changes apply immediately to new checkouts. Active contracts keep the price and terms they were rented at."
                : "Read-only view. Editing machine configuration requires the machines.manage permission."
            }
            icon={Cpu}
          />
          <div className="border-t border-line px-5 py-5 sm:px-6">
            {canManage ? (
              <MachineForm machine={machine} />
            ) : (
              <p className="rounded-xl border border-line bg-[#fafbfd] px-4 py-3 text-[13px] leading-relaxed text-muted-strong">
                You can review this machine&apos;s specifications, utilization and contracts here. Ask a super admin
                to grant <span className="font-semibold text-ink">machines.manage</span> to edit pricing, capacity or
                storefront status.
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-5 lg:sticky lg:top-24">
          <Card className="overflow-hidden">
            <div className="relative h-44 w-full bg-[#0b2138]">
              <HardwarePhoto
                machine={machine}
                grade="dark"
                sizes="48px"
              />
            </div>
            <div className="p-4">
              <p className="font-display text-[15px] font-bold text-ink">{machine.name}</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-strong">{machine.tagline}</p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-muted-strong">Utilization</span>
                  <span className="font-semibold text-ink num">{util.toFixed(1)}%</span>
                </div>
                <Progress value={util} tone={util > 90 ? "warning" : "royal"} className="mt-2" />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3 py-2">
                  <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Hashrate</dt>
                  <dd className="mt-0.5 font-semibold text-ink num">
                    {formatNumber(machine.hashrateValue, 2)} {machine.hashrateUnit}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3 py-2">
                  <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Power</dt>
                  <dd className="mt-0.5 font-semibold text-ink num">{formatPower(machine.powerW)}</dd>
                </div>
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3 py-2">
                  <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Efficiency</dt>
                  <dd className="mt-0.5 font-semibold text-ink num">
                    {formatNumber(machine.efficiency, 1)} {machine.efficiencyUnit}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-[#fafbfd] px-3 py-2">
                  <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Cooling</dt>
                  <dd className="mt-0.5 truncate font-semibold text-ink">{machine.cooling}</dd>
                </div>
              </dl>
              {machine.status === "active" && (
                <Link
                  href={`/machines/${machine.slug}`}
                  className="mt-4 inline-flex min-h-10 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy"
                >
                  View public listing <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Contracts on this machine"
              description={live.length ? `${live.length} active or pending.` : "No live contracts right now."}
              icon={Package}
            />
            {contracts.length === 0 ? (
              <EmptyState icon={Package} title="No contracts yet" description="Contracts will appear here once customers rent this machine." className="py-8" />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {contracts
                  .slice()
                  .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
                  .slice(0, 6)
                  .map((c) => {
                    const customer = db.profiles.find((p) => p.id === c.userId);
                    return (
                      <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-semibold text-ink">{customer?.fullName ?? "Customer"}</p>
                          <p className="truncate text-[11.5px] text-muted-strong num">
                            {c.code} · {formatNumber(c.capacity, 2)} {c.capacityUnit} · {formatDate(c.startDate)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <StatusBadge status={c.status} />
                          {can(admin, "contracts.view") && (
                            <Link
                              href={`/admin/contracts/${c.id}`}
                              className="mt-1 block text-[11.5px] font-semibold text-royal hover:text-navy"
                            >
                              Open
                            </Link>
                          )}
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
            {showOperations && (
              <div className="border-t border-line px-5 py-3.5 sm:px-6">
                <Link href="/admin/operations" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Fleet operations <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
