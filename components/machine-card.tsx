import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Machine } from "@/lib/types";
import { COINS } from "@/lib/constants";
import { formatNumber, formatUsd } from "@/lib/utils";
import { machineUtilization } from "@/lib/repo";
import { Badge, ButtonLink } from "@/components/ui";
import { ArcFrame } from "@/components/visual/arc-frame";
import { HardwarePhoto } from "@/components/visual/photo";

export function MachineCard({
  machine,
  ctaHref,
  compact = false,
  featured = false,
  themed = false,
}: {
  machine: Machine;
  ctaHref?: string;
  compact?: boolean;
  featured?: boolean;
  /** Use the themed customer-dashboard button style for the CTA. */
  themed?: boolean;
}) {
  const href = ctaHref ?? `/machines/${machine.slug}`;
  const util = Math.round(machineUtilization(machine));
  const coin = COINS[machine.coin];
  const soldOut = machine.availableCapacity <= 0;
  const available = machine.status === "active" && !soldOut;

  const card = (
    <article
      className={[
        "card-lift group flex h-full flex-col overflow-hidden bg-white",
        featured
          ? "rounded-[23px]"
          : "rounded-[20px] border border-line hover:border-[#cfdae6]",
      ].join(" ")}
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-[16/10] overflow-hidden bg-[#0b2138]"
      >
        <HardwarePhoto
          machine={machine}
          grade="card"
          imgClassName="photo-zoom"
          sizes={
            featured
              ? "(min-width: 1280px) 780px, (min-width: 640px) 66vw, 100vw"
              : "(min-width: 1280px) 420px, (min-width: 640px) 50vw, 100vw"
          }
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(9,27,46,0.12)_0%,rgba(9,27,46,0)_38%,rgba(9,27,46,0.6)_100%)]"
          aria-hidden="true"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#091B2E]/72 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-white ring-1 ring-white/15">
            {machine.category}
          </span>
          {featured && (
            <span className="rounded-full bg-[#D9B66F] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#091B2E]">
              Featured
            </span>
          )}
        </div>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#091B2E]/72 px-2.5 py-1 text-[10.5px] font-semibold text-white ring-1 ring-white/15">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              available ? "bg-[#4ADE9B]" : machine.status === "maintenance" ? "bg-[#E5A13B]" : "bg-[#F08A8A]"
            }`}
          />
          {available ? "Available" : machine.status === "maintenance" ? "Maintenance" : "Fully allocated"}
        </span>
        <span className="absolute bottom-2.5 left-3 rounded-md bg-[#091B2E]/78 px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-white/80">
          Illustrative hardware · not the exact model
        </span>
      </Link>

      <div className={featured ? "flex flex-1 flex-col p-6 sm:p-7" : "flex flex-1 flex-col p-5"}>
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-goldink">
            {machine.series}
          </p>
          <Badge tone="gold">{coin.symbol}</Badge>
        </div>
        <h3
          className={
            featured
              ? "mt-2 font-display text-[24px] font-bold tracking-[-0.025em] text-ink sm:text-[28px]"
              : "mt-1.5 font-display text-[19px] font-bold tracking-[-0.02em] text-ink"
          }
        >
          <Link href={href} className="transition-colors hover:text-royal">
            {machine.name}
          </Link>
        </h3>
        <p className={`mt-2 leading-relaxed text-muted ${featured ? "text-[14.5px]" : "text-[13px] line-clamp-2"}`}>
          {machine.tagline}
        </p>

        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
          <div className="bg-[#f8fafc] px-3 py-2.5">
            <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">Hashrate</dt>
            <dd className="mt-1 font-mono text-[12.5px] font-semibold leading-tight text-ink num">
              {formatNumber(machine.hashrateValue, 2)}{" "}
              <span className="text-[10px] font-medium text-muted">{machine.hashrateUnit}</span>
            </dd>
          </div>
          <div className="bg-[#f8fafc] px-3 py-2.5">
            <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">Power</dt>
            <dd className="mt-1 font-mono text-[12.5px] font-semibold leading-tight text-ink num">
              {machine.powerW >= 1000 ? `${(machine.powerW / 1000).toFixed(2)} kW` : `${machine.powerW} W`}
            </dd>
          </div>
          <div className="bg-[#f8fafc] px-3 py-2.5">
            <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">Efficiency</dt>
            <dd className="mt-1 font-mono text-[12.5px] font-semibold leading-tight text-ink num">
              {formatNumber(machine.efficiency, 2)}{" "}
              <span className="text-[10px] font-medium text-muted">{machine.efficiencyUnit}</span>
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-muted">Capacity utilization</span>
            <span className="font-mono text-[11.5px] font-semibold text-ink num">{util}%</span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#e8edf3]">
            <div className="h-full rounded-full bg-[#174b78]" style={{ width: `${Math.min(100, util)}%` }} />
          </div>
          <p className="mt-1.5 font-mono text-[10.5px] text-muted num">
            {formatNumber(machine.availableCapacity, 2)} of {formatNumber(machine.totalCapacity, 2)} {machine.capacityUnit} available
          </p>
        </div>

        {!compact ? (
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">From</p>
              <p className="mt-1 font-display text-[24px] font-extrabold leading-none tracking-[-0.02em] text-ink num">
                {formatUsd(machine.pricePerUnitDay)}
                <span className="ml-1.5 text-[12px] font-medium text-muted">/ {machine.capacityUnit} / day</span>
              </p>
              <p className="mt-1.5 text-[11.5px] text-muted">
                {machine.minDays}–{machine.maxDays} day terms · service fee applies
              </p>
            </div>
            {themed ? (
              <ButtonLink href={href} variant={ctaHref ? "primary" : "outline"} size="md" className="shrink-0">
                {ctaHref ? "Rent capacity" : "View machine"} <ArrowUpRight className="h-3.5 w-3.5" />
              </ButtonLink>
            ) : (
              <Link
                href={href}
                className={
                  featured
                    ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#d9b66f] px-4 text-[13.5px] font-semibold text-[#091b2e] transition-colors hover:bg-[#e8cd96] active:bg-[#c9a55c]"
                    : "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#102a46] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#174b78]"
                }
              >
                {ctaHref ? "Rent capacity" : "View machine"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-4 border-t border-line pt-4">
            {themed ? (
              <ButtonLink href={href} variant={ctaHref ? "primary" : "outline"} size="md" className="w-full">
                {ctaHref ? "Rent capacity" : "View machine"} <ArrowUpRight className="h-3.5 w-3.5" />
              </ButtonLink>
            ) : (
              <Link
                href={href}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#102a46] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#174b78]"
              >
                {ctaHref ? "Rent capacity" : "View machine"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );

  if (featured) {
    return (
      <ArcFrame className="arc-frame h-full">
        <div className="arc-inner h-full">{card}</div>
      </ArcFrame>
    );
  }
  return card;
}
