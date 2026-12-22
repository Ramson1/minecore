import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import { MachineCard } from "@/components/machine-card";
import { Button, ButtonLink, EmptyState, RiskNote } from "@/components/ui";
import { PageHero } from "@/components/visual/page-hero";
import { Reveal } from "@/components/visual/reveal";
import { MACHINE_CATEGORIES } from "@/lib/constants";
import { listMachines } from "@/lib/repo";
import type { MachineCategory } from "@/lib/types";

export const metadata: Metadata = {
  title: "Mining Machines & Rental Capacity",
  description:
    "Compare managed SHA-256, Scrypt, kHeavyHash and Etchash mining machines. See hashrate, power, efficiency, live availability and rental pricing per capacity unit per day.",
  alternates: { canonical: "/machines" },
};

const SORTS = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "hashrate-desc", label: "Hashrate: high to low" },
  { value: "efficiency-asc", label: "Efficiency: best first" },
  { value: "capacity-desc", label: "Availability: most first" },
] as const;

type SortKey = (typeof SORTS)[number]["value"];

interface MachinesSearch {
  q?: string;
  category?: string;
  availability?: string;
  sort?: string;
}

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function filterMachines(params: MachinesSearch) {
  const q = (params.q ?? "").trim().toLowerCase();
  const category = (params.category ?? "").trim();
  const availability = params.availability === "available" ? "available" : "all";
  const sort = (SORTS.find((s) => s.value === params.sort)?.value ?? "recommended") as SortKey;

  let rows = listMachines({ includeInactive: true }).filter((m) => m.status !== "inactive");

  if (q) {
    rows = rows.filter((m) =>
      [m.name, m.series, m.algorithm, m.category, m.tagline, m.coin].some((v) => v.toLowerCase().includes(q)),
    );
  }
  if (category && MACHINE_CATEGORIES.includes(category as MachineCategory)) {
    rows = rows.filter((m) => m.category === category);
  }
  if (availability === "available") {
    rows = rows.filter((m) => m.status === "active" && m.availableCapacity > 0);
  }

  const sorted = rows.slice();
  switch (sort) {
    case "price-asc":
      sorted.sort((a, b) => a.pricePerUnitDay - b.pricePerUnitDay);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.pricePerUnitDay - a.pricePerUnitDay);
      break;
    case "hashrate-desc":
      sorted.sort((a, b) => b.hashrateValue - a.hashrateValue);
      break;
    case "efficiency-asc":
      sorted.sort((a, b) => a.efficiency - b.efficiency);
      break;
    case "capacity-desc":
      sorted.sort((a, b) => b.availableCapacity - a.availableCapacity);
      break;
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.pricePerUnitDay - b.pricePerUnitDay);
  }
  return { rows: sorted, q, category, availability, sort };
}

async function MachinesResults({ params }: { params: MachinesSearch }) {
  await io();
  const { rows, q, category, availability, sort } = filterMachines(params);
  const total = listMachines({ includeInactive: true }).filter((m) => m.status !== "inactive").length;
  const filtered = Boolean(q || category || availability === "available" || sort !== "recommended");

  return (
    <>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-muted-strong" aria-live="polite">
          Showing <span className="font-semibold text-ink num">{rows.length}</span> of{" "}
          <span className="font-semibold text-ink num">{total}</span> machines
          {q && (
            <>
              {" "}
              for <span className="font-semibold text-ink">&ldquo;{q}&rdquo;</span>
            </>
          )}
        </p>
        {filtered && (
          <Link
            href="/machines"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-royal hover:bg-royal/5"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset filters
          </Link>
        )}
      </div>

      {rows.length ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((m) => (
            <MachineCard key={m.id} machine={m} />
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-[#cfdae6] bg-white">
          <EmptyState
            icon={Search}
            title="No machines match those filters"
            description="Try a different algorithm or clear the filters to see the full managed fleet. New capacity is added as machines come online."
            action={
              <ButtonLink href="/machines" variant="outline" size="sm">
                Clear filters
              </ButtonLink>
            }
          />
        </div>
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading machines">
      {[0, 1, 2].map((i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="skeleton aspect-[16/10] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-5 w-2/3" />
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export const instant = false;

export default async function MachinesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  await io();
  const query = {
    q: pick(sp.q) ?? "",
    category: pick(sp.category) ?? "",
    availability: pick(sp.availability) ?? "all",
    sort: pick(sp.sort) ?? "recommended",
  };

  const activeCount = listMachines().length;

  return (
    <>
      <PageHero
        photo="facility-rack-rows"
        eyebrow="Mining marketplace"
        title="Managed mining machines,"
        accent="rented by capacity."
        description="Every machine is owned, hosted and maintained by MineCore. Pick a machine, choose how much of its capacity you want and for how long. Prices are per capacity unit per day, before the service fee."
      >
        <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-white/75">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6ff0b0]" aria-hidden="true" /> {activeCount} machines accepting
            contracts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-champagne" aria-hidden="true" /> Output figures are illustrative
            estimates
          </span>
        </div>
      </PageHero>

      <section className="bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
          {/* Filter bar */}
          <Reveal>
            <form
              method="GET"
              action="/machines"
              className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(9,27,46,0.04),0_16px_40px_-32px_rgba(16,42,70,0.3)] sm:p-5 lg:grid lg:grid-cols-[1.5fr_repeat(3,1fr)_auto] lg:items-end lg:gap-4"
              role="search"
              aria-label="Filter mining machines"
            >
              <div>
                <label
                  htmlFor="q"
                  className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted"
                >
                  Search
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="q"
                    name="q"
                    defaultValue={query.q}
                    placeholder="Machine, algorithm or coin"
                    className="field-input pl-9"
                  />
                </div>
              </div>

              <div className="mt-4 lg:mt-0">
                <label
                  htmlFor="category"
                  className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted"
                >
                  Algorithm
                </label>
                <select id="category" name="category" defaultValue={query.category} className="field-input">
                  <option value="">All algorithms</option>
                  {MACHINE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 lg:mt-0">
                <label
                  htmlFor="availability"
                  className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted"
                >
                  Availability
                </label>
                <select id="availability" name="availability" defaultValue={query.availability} className="field-input">
                  <option value="all">All listed machines</option>
                  <option value="available">Capacity available now</option>
                </select>
              </div>

              <div className="mt-4 lg:mt-0">
                <label
                  htmlFor="sort"
                  className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted"
                >
                  Sort by
                </label>
                <select id="sort" name="sort" defaultValue={query.sort} className="field-input">
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 lg:mt-0 lg:pb-px">
                <Button type="submit" className="w-full lg:w-auto">
                  <SlidersHorizontal className="h-4 w-4" /> Apply
                </Button>
              </div>
            </form>
          </Reveal>

          <Suspense fallback={<ResultsSkeleton />}>
            <MachinesResults params={query} />
          </Suspense>

          <RiskNote className="mt-8">
            Rental prices and availability can change without notice. Estimated output is a projection based on
            current network conditions and machine specifications, not a promise of returns. Read the{" "}
            <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
              Mining Risk Disclosure
            </Link>{" "}
            and{" "}
            <Link href="/legal/terms" className="font-semibold underline underline-offset-2">
              Terms of Service
            </Link>{" "}
            before renting.
          </RiskNote>

          <Reveal className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e3d3b4] bg-[#fbf7ef] p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="font-display text-[17px] font-bold tracking-[-0.015em] text-ink">
                Not sure which machine fits your budget?
              </p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-2">
                See how rental cost, service fee and estimated output are calculated before you commit.
              </p>
            </div>
            <ButtonLink href="/how-it-works" variant="outline" className="shrink-0">
              How it works <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </Reveal>
        </div>
      </section>
    </>
  );
}
