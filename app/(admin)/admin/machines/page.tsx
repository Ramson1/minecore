import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  Gauge,
  Pencil,
  Plus,
  Power,
  Search,
  Settings2,
  Trash2,
  Wrench,
} from "lucide-react";

import { ConfirmSubmit, SubmitButton } from "@/components/controls";
import { HardwarePhoto } from "@/components/visual/photo";
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  Progress,
  Select,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { deleteMachineAction, toggleMachineStatusAction } from "@/lib/actions/admin";
import { can, requireAdmin } from "@/lib/auth";
import { MACHINE_CATEGORIES, MACHINE_STATUSES, statusLabel } from "@/lib/constants";
import { getDb } from "@/lib/demo/store";
import { machineUtilization } from "@/lib/repo";
import { cn, formatNumber, formatPower, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Machines",
  description: "Manage the MineCore mining fleet catalog, availability, pricing and lifecycle status.",
};

export const instant = false;

export default async function AdminMachinesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; category?: string; saved?: string; error?: string; id?: string }>;
}) {
  const admin = await requireAdmin("machines.view");
  const sp = await searchParams;
  const db = getDb();
  const all = db.machines;
  const manage = can(admin, "machines.manage");

  const q = (sp.q ?? "").trim().toLowerCase();
  const statusFilter = MACHINE_STATUSES.includes(sp.status as (typeof MACHINE_STATUSES)[number]) ? (sp.status as string) : "all";
  const catFilter = MACHINE_CATEGORIES.includes(sp.category as (typeof MACHINE_CATEGORIES)[number]) ? (sp.category as string) : "all";

  const filtered = all.filter((m) => {
    if (statusFilter !== "all" && m.status !== statusFilter) return false;
    if (catFilter !== "all" && m.category !== catFilter) return false;
    if (q) {
      const hay = `${m.name} ${m.series} ${m.slug} ${m.algorithm} ${m.coin}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalCapacity = all.reduce((s, m) => s + m.totalCapacity, 0);
  const availCapacity = all.reduce((s, m) => s + m.availableCapacity, 0);
  const usedPct = totalCapacity > 0 ? ((totalCapacity - availCapacity) / totalCapacity) * 100 : 0;
  const activeCount = all.filter((m) => m.status === "active").length;
  const maintenance = all.filter((m) => m.status === "maintenance");
  const hasFilters = q !== "" || statusFilter !== "all" || catFilter !== "all";

  const contractsByMachine = new Map<string, number>();
  for (const c of db.contracts) {
    if (c.status === "active" || c.status === "pending") {
      contractsByMachine.set(c.machineId, (contractsByMachine.get(c.machineId) ?? 0) + 1);
    }
  }
  const errorMachine = sp.error === "in-use" ? all.find((m) => m.id === sp.id) : undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Mining fleet"
        title="Machines"
        description="The hardware catalog customers rent from. Manage specifications, capacity, illustrative output estimates, pricing and storefront visibility."
        actions={
          manage ? (
            <ButtonLink href="/admin/machines/new" variant="gold">
              <Plus className="h-4 w-4" /> Add machine
            </ButtonLink>
          ) : undefined
        }
      />

      {sp.saved === "created" && (
        <Alert tone="success" className="mb-5" title="Machine added">
          The new machine is now in the fleet catalog. Set its status to active to make it visible on the marketplace.
        </Alert>
      )}
      {sp.saved === "updated" && (
        <Alert tone="success" className="mb-5" title="Machine updated">
          Changes were saved to the machine configuration and written to the audit trail.
        </Alert>
      )}
      {sp.saved === "deleted" && (
        <Alert tone="success" className="mb-5" title="Machine removed">
          The machine was removed from the catalog. Historical contracts and ledger records are unchanged.
        </Alert>
      )}
      {sp.error === "in-use" && (
        <Alert tone="error" className="mb-5" title="Machine has active contracts">
          {errorMachine ? <strong>{errorMachine.name}</strong> : "This machine"} still has active or pending contracts.
          Set its status to inactive or maintenance instead of deleting it, so existing contracts stay intact.
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Machines in catalog" value={all.length} hint={`${activeCount} active on the marketplace`} icon={Cpu} />
        <StatCard
          label="Fleet capacity used"
          value={`${usedPct.toFixed(1)}%`}
          hint={`${formatNumber(totalCapacity - availCapacity, 0)} used of ${formatNumber(totalCapacity, 0)} total`}
          icon={Gauge}
          tone="info"
        />
        <StatCard
          label="Available capacity"
          value={formatNumber(availCapacity, 0)}
          hint="Rentable across active and inactive machines"
          icon={Settings2}
          tone="success"
        />
        <StatCard
          label="In maintenance"
          value={maintenance.length}
          hint={maintenance.length ? maintenance.map((m) => m.name).join(", ") : "No machines scheduled"}
          icon={Wrench}
          tone={maintenance.length ? "warning" : "default"}
        />
      </div>

      <Card className="mt-5">
        <CardHeader title="Filter fleet" description="Search by name, series, slug, algorithm or coin." icon={Search} />
        <form method="get" className="grid gap-3 border-t border-line px-5 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
          <div>
            <label htmlFor="mach-q" className="field-label">
              Search
            </label>
            <Input id="mach-q" name="q" defaultValue={sp.q ?? ""} placeholder="e.g. Atlas, hydro, SHA-256…" />
          </div>
          <div>
            <label htmlFor="mach-status" className="field-label">
              Status
            </label>
            <Select id="mach-status" name="status" defaultValue={statusFilter}>
              <option value="all">All statuses</option>
              {MACHINE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="mach-cat" className="field-label">
              Category
            </label>
            <Select id="mach-cat" name="category" defaultValue={catFilter}>
              <option value="all">All categories</option>
              {MACHINE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="md" className="flex-1 lg:flex-none">
              Apply
            </Button>
            {hasFilters && (
              <ButtonLink href="/admin/machines" variant="outline" size="md">
                Reset
              </ButtonLink>
            )}
          </div>
        </form>
      </Card>

      <div className="mt-5">
        {filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={Cpu}
              title={all.length === 0 ? "No machines in the catalog" : "No machines match these filters"}
              description={
                all.length === 0
                  ? "Add the first machine to start offering mining capacity."
                  : "Try a different status, category or search term."
              }
              action={
                all.length === 0 && manage ? (
                  <ButtonLink href="/admin/machines/new" variant="primary">
                    <Plus className="h-4 w-4" /> Add machine
                  </ButtonLink>
                ) : hasFilters ? (
                  <ButtonLink href="/admin/machines" variant="outline">
                    Clear filters
                  </ButtonLink>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <>
            {/* Desktop table */}
            <Card className="hidden overflow-hidden lg:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-3 font-semibold">Machine</th>
                      <th className="px-4 py-3 font-semibold">Specs</th>
                      <th className="px-4 py-3 font-semibold">Capacity</th>
                      <th className="px-4 py-3 text-right font-semibold">Rental price</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Live contracts</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((m) => {
                      const util = machineUtilization(m);
                      const live = contractsByMachine.get(m.id) ?? 0;
                      return (
                        <tr key={m.id} className="align-middle hover:bg-[#fafbfd]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <span className="block h-[46px] w-[74px] shrink-0 overflow-hidden rounded-lg border border-line bg-[#0b2138]">
                                <HardwarePhoto
                                  machine={m}
                                  grade="dark"
                                  sizes="48px"
                                />
                              </span>
                              <div className="min-w-0">
                                <Link href={`/admin/machines/${m.id}`} className="block truncate font-semibold text-ink hover:text-royal">
                                  {m.name}
                                </Link>
                                <p className="truncate text-[11.5px] text-muted-strong">
                                  {m.series} · <span className="font-mono">{m.slug}</span>
                                </p>
                                {m.featured && (
                                  <Badge tone="gold" className="mt-1">
                                    Featured
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink num">
                              {formatNumber(m.hashrateValue, 2)} {m.hashrateUnit}
                            </p>
                            <p className="text-[11.5px] text-muted-strong num">
                              {formatPower(m.powerW)} · {formatNumber(m.efficiency, 1)} {m.efficiencyUnit} · {m.category}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink num">
                              {formatNumber(m.availableCapacity, 2)}
                              <span className="font-normal text-muted-strong"> / {formatNumber(m.totalCapacity, 2)} {m.capacityUnit}</span>
                            </p>
                            <Progress value={util} tone={util > 90 ? "warning" : "royal"} className="mt-1.5 w-32" />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <p className="font-semibold text-ink num">{formatUsd(m.pricePerUnitDay)}</p>
                            <p className="text-[11.5px] text-muted-strong">per {m.capacityUnit}/day</p>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={m.status} />
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-ink num">{live}</td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <ButtonLink href={`/admin/machines/${m.id}`} variant="outline" size="sm">
                                <Pencil className="h-3.5 w-3.5" /> Edit
                              </ButtonLink>
                              {manage && (
                                <>
                                  <form action={toggleMachineStatusAction}>
                                    <input type="hidden" name="id" value={m.id} />
                                    <SubmitButton variant="soft" size="sm" pendingText="…">
                                      <Power className="h-3.5 w-3.5" /> {m.status === "inactive" ? "Activate" : "Deactivate"}
                                    </SubmitButton>
                                  </form>
                                  <form action={deleteMachineAction}>
                                    <input type="hidden" name="id" value={m.id} />
                                    <ConfirmSubmit
                                      message={`Remove ${m.name} from the catalog? Contract history is preserved. This is logged to the audit trail.`}
                                      pendingText="Removing…"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" /> Delete
                                    </ConfirmSubmit>
                                  </form>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Mobile / tablet cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:hidden">
              {filtered.map((m) => {
                const util = machineUtilization(m);
                const live = contractsByMachine.get(m.id) ?? 0;
                return (
                  <Card key={m.id} className="overflow-hidden">
                    <div className="relative h-36 w-full bg-[#0b2138]">
                      <HardwarePhoto
                        machine={m}
                        grade="dark"
                        sizes="48px"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <StatusBadge status={m.status} />
                        {m.featured && <Badge tone="gold">Featured</Badge>}
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link href={`/admin/machines/${m.id}`} className="block truncate font-display text-[16px] font-bold text-ink">
                            {m.name}
                          </Link>
                          <p className="truncate text-[11.5px] text-muted-strong">
                            {m.series} · {m.category}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-display text-[16px] font-extrabold text-ink num">{formatUsd(m.pricePerUnitDay)}</p>
                          <p className="text-[10.5px] text-muted-strong">per {m.capacityUnit}/day</p>
                        </div>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-line bg-[#fafbfd] px-3 py-2.5 text-[11.5px]">
                        <div>
                          <dt className="text-muted-strong">Hashrate</dt>
                          <dd className="font-semibold text-ink num">
                            {formatNumber(m.hashrateValue, 2)} {m.hashrateUnit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-strong">Power</dt>
                          <dd className="font-semibold text-ink num">{formatPower(m.powerW)}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-strong">Capacity available</dt>
                          <dd className="font-semibold text-ink num">
                            {formatNumber(m.availableCapacity, 2)} / {formatNumber(m.totalCapacity, 2)} {m.capacityUnit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-strong">Live contracts</dt>
                          <dd className="font-semibold text-ink num">{live}</dd>
                        </div>
                      </dl>
                      <Progress value={util} tone={util > 90 ? "warning" : "royal"} className="mt-3" />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <ButtonLink href={`/admin/machines/${m.id}`} variant="primary" size="sm" className="flex-1">
                          <Pencil className="h-3.5 w-3.5" /> Edit machine
                        </ButtonLink>
                        {manage && (
                          <form action={toggleMachineStatusAction}>
                            <input type="hidden" name="id" value={m.id} />
                            <SubmitButton variant="outline" size="sm" pendingText="…">
                              <Power className="h-3.5 w-3.5" /> {m.status === "inactive" ? "Activate" : "Deactivate"}
                            </SubmitButton>
                          </form>
                        )}
                      </div>
                      {manage && (
                        <form action={deleteMachineAction} className="mt-2">
                          <input type="hidden" name="id" value={m.id} />
                          <ConfirmSubmit
                            className={cn("w-full")}
                            message={`Remove ${m.name} from the catalog? Contract history is preserved. This is logged to the audit trail.`}
                            pendingText="Removing…"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove from catalog
                          </ConfirmSubmit>
                        </form>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {!manage && (
        <Alert tone="info" className="mt-5">
          Your role can view the fleet catalog but cannot create, edit, activate or remove machines. That requires the{" "}
          <span className="font-mono font-semibold">machines.manage</span> permission.
        </Alert>
      )}

      <div className="mt-4 flex items-center gap-2 text-[12px] text-muted-strong">
        <ArrowRight className="h-3.5 w-3.5" />
        Storefront visibility: only machines with status <strong className="font-semibold text-ink">Active</strong> appear on the public
        marketplace and can be rented by customers.
        {can(admin, "contracts.view") && (
          <Link href="/admin/contracts" className="ml-auto inline-flex items-center gap-1 font-semibold text-royal hover:text-navy">
            View contracts <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
