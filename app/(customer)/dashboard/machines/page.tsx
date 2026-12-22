import type { Metadata } from "next";
import Link from "next/link";
import { Cpu, Filter, Search, SlidersHorizontal, Wallet, X } from "lucide-react";

import { MachineCard } from "@/components/machine-card";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  PageHeader,
  RiskNote,
  Select,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { MACHINE_CATEGORIES } from "@/lib/constants";
import { assetBalance, featuredMachines, listMachines } from "@/lib/repo";
import { formatUsd, cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Rent mining capacity from the active MineCore fleet.",
};

type SP = Promise<{
  q?: string;
  category?: string;
  availability?: string;
  sort?: string;
}>;

export const instant = false;

export default async function MarketplacePage({ searchParams }: { searchParams: SP }) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const category = MACHINE_CATEGORIES.includes(sp.category as (typeof MACHINE_CATEGORIES)[number]) ? (sp.category as string) : "";
  const availability = sp.availability === "available" ? "available" : "";
  const sort = ["price-asc", "price-desc", "hashrate-desc", "util-asc"].includes(sp.sort ?? "") ? (sp.sort as string) : "featured";

  const usd = assetBalance(user.id, "USD");
  const all = listMachines();

  let rows = all.filter((m) => {
    if (category && m.category !== category) return false;
    if (availability === "available" && m.availableCapacity <= 0) return false;
    if (q) {
      const needle = q.toLowerCase();
      const hay = `${m.name} ${m.series} ${m.algorithm} ${m.coin} ${m.tagline}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  rows = rows.sort((a, b) => {
    if (sort === "price-asc") return a.pricePerUnitDay - b.pricePerUnitDay;
    if (sort === "price-desc") return b.pricePerUnitDay - a.pricePerUnitDay;
    if (sort === "hashrate-desc") return b.hashrateValue - a.hashrateValue;
    if (sort === "util-asc") return b.availableCapacity / b.totalCapacity - a.availableCapacity / a.totalCapacity;
    return Number(b.featured) - Number(a.featured) || b.availableCapacity - a.availableCapacity;
  });

  const featured = featuredMachines().slice(0, 3);
  const hasFilters = Boolean(q || category || availability || sort !== "featured");
  const activeNow = all.filter((m) => m.availableCapacity > 0).length;

  return (
    <div>
      <PageHeader
        eyebrow="Mining power marketplace"
        title="Rent mining capacity"
        description="Choose an active machine from the MineCore fleet, set your capacity and term, and start a contract in minutes. All output figures are illustrative estimates."
        actions={
          <>
            <ButtonLink href="/dashboard/deposit" variant="outline" size="md">
              <Wallet className="h-4 w-4" /> Deposit funds
            </ButtonLink>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[13px] font-semibold text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16a36a]" />
              {formatUsd(usd.available)} <span className="font-normal text-muted-strong">available</span>
            </span>
          </>
        }
      />

      {user.status !== "active" && (
        <Alert tone="warning" className="mb-5">
          Your account is {user.status}. You can browse machines, but new rentals require an active account.
        </Alert>
      )}

      {/* Featured strip */}
      {!hasFilters && featured.length > 0 && (
        <section aria-labelledby="featured-heading" className="mb-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="featured-heading" className="font-display text-[16px] font-bold tracking-[-0.015em] text-ink">
              Featured fleet picks
            </h2>
            <span className="text-[12px] text-muted-strong">Illustrative estimates only</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {featured.map((m) => (
              <div key={m.id} className="relative overflow-hidden rounded-2xl border border-[#e6d8bf] bg-gradient-to-br from-[#fbf7ef] to-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8b683e]">{m.series}</p>
                    <p className="mt-0.5 truncate font-display text-[14.5px] font-bold text-ink">{m.name}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#102a46] px-2 py-0.5 text-[10.5px] font-bold text-champagne">
                    {m.category}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] text-muted-strong num">
                  {formatUsd(m.pricePerUnitDay)} / {m.capacityUnit} / day · {m.hashrateValue} {m.hashrateUnit}
                </p>
                <ButtonLink
                  href={`/dashboard/checkout/${m.id}`}
                  variant="primary"
                  size="md"
                  className="mt-3 w-full"
                >
                  <Cpu className="h-4 w-4" /> Configure rental
                </ButtonLink>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter bar */}
      <Card className="mb-6 p-4 sm:p-5">
        <form method="GET" action="/dashboard/machines" className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end">
          <div>
            <label htmlFor="mq" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input id="mq" name="q" defaultValue={q} placeholder="Machine, coin, algorithm…" className="!pl-10" />
            </div>
          </div>
          <div>
            <label htmlFor="mcat" className="field-label">
              Algorithm category
            </label>
            <Select id="mcat" name="category" defaultValue={category}>
              <option value="">All categories</option>
              {MACHINE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="mavail" className="field-label">
              Availability
            </label>
            <Select id="mavail" name="availability" defaultValue={availability}>
              <option value="">All active machines</option>
              <option value="available">Capacity available now</option>
            </Select>
          </div>
          <div>
            <label htmlFor="msort" className="field-label">
              Sort by
            </label>
            <Select id="msort" name="sort" defaultValue={sort}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="hashrate-desc">Hashrate: high to low</option>
              <option value="util-asc">Most available first</option>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="md" className="flex-1 lg:flex-none">
              <Filter className="h-4 w-4" /> Apply
            </Button>
            {hasFilters && (
              <ButtonLink href="/dashboard/machines" variant="ghost" size="icon" aria-label="Clear filters">
                <X className="h-4 w-4" />
              </ButtonLink>
            )}
          </div>
        </form>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[12.5px] text-muted-strong">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-royal" />
            Showing <strong className="font-semibold text-ink num">{rows.length}</strong> of {all.length} active machines ·{" "}
            <strong className="font-semibold text-ink num">{activeNow}</strong> with capacity available
          </span>
          <Link href="/machines" className="font-semibold text-royal hover:text-navy">
            Browse public catalog
          </Link>
        </div>
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Cpu}
            title="No machines match your filters"
            description="Try a different algorithm category, clear the search or show all active machines."
            action={
              <ButtonLink href="/dashboard/machines" variant="primary" size="md">
                Clear filters
              </ButtonLink>
            }
          />
        </Card>
      ) : (
        <div className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3")}>
          {rows.map((m) => (
            <MachineCard
              key={m.id}
              machine={m}
              themed
              ctaHref={m.availableCapacity > 0 ? `/dashboard/checkout/${m.id}` : undefined}
            />
          ))}
        </div>
      )}

      <RiskNote className="mt-6">
        Rental prices exclude the {""}
        <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
          variable mining outputs
        </Link>{" "}
        and are shown per capacity unit per day plus a service fee at checkout. Estimated output is illustrative, not a
        forecast or guarantee.
      </RiskNote>
    </div>
  );
}
