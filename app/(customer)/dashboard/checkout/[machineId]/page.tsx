import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Cpu,
  Gauge,
  ShieldCheck,
  Snowflake,
  Wallet,
  Zap,
} from "lucide-react";

import { CheckoutForm } from "@/components/forms/checkout-form";
import { HardwarePhoto } from "@/components/visual/photo";
import { Alert, Badge, Card, CardHeader, PageHeader, RiskNote } from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { COINS } from "@/lib/constants";
import { assetBalance, getMachine, getSettings, machineUtilization } from "@/lib/repo";
import { durationOptions, suggestedCapacities } from "@/lib/rental";
import { formatNumber, formatPower, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Rental checkout",
  description: "Configure capacity and duration for your MineCore mining contract.",
};

export default async function CheckoutPage({ params }: { params: Promise<{ machineId: string }> }) {
  const { machineId } = await params;
  const user = await requireCustomer();
  const machine = getMachine(machineId);
  if (!machine || machine.status === "inactive") notFound();

  const settings = getSettings();
  const coin = COINS[machine.coin];
  const usd = assetBalance(user.id, "USD");
  const durations = durationOptions(machine, settings);
  const capacities = suggestedCapacities(machine).filter((c) => c > 0);
  const util = Math.round(machineUtilization(machine));
  const coinPrice = settings.coinPrices[machine.coin] ?? 0;

  return (
    <div>
      <Link
        href="/dashboard/machines"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to marketplace
      </Link>

      <PageHeader
        eyebrow="Rental checkout"
        title={machine.name}
        description={machine.tagline}
        actions={
          <>
            <Badge tone="gold">{coin.symbol} · primary payout</Badge>
            <Badge tone={machine.status === "active" ? "success" : "warning"} dot>
              {machine.status === "active" ? "Accepting contracts" : machine.status === "maintenance" ? "In maintenance" : "Inactive"}
            </Badge>
          </>
        }
      />

      {machine.status === "maintenance" && (
        <Alert tone="warning" className="mb-5">
          This machine is in scheduled maintenance. You can review the configuration below, but new contracts cannot be
          submitted until maintenance completes.
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {/* Left: machine summary */}
        <div className="space-y-5">
          <div className="overflow-hidden rounded-[22px] border border-line bg-[#0b2138] shadow-[0_24px_60px_-36px_rgba(5,15,28,0.8)]">
            <div className="aspect-[16/10]">
              <HardwarePhoto
                machine={machine}
                grade="dark"
                sizes="(min-width: 1024px) 480px, (min-width: 640px) 80vw, 100vw"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#07192c] px-4 py-3 text-[12px] text-white/60">
              <span>Illustrative hardware plate</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-white/85">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6ff0b0]" /> {formatNumber(machine.availableCapacity, 2)} {machine.capacityUnit} available
              </span>
            </div>
          </div>

          <Card>
            <CardHeader title="Machine at a glance" description={`${machine.series} · ${machine.category}`} icon={Cpu} />
            <dl className="grid grid-cols-2 gap-px border-t border-line bg-line">
              {[
                { k: "Hashrate", v: `${formatNumber(machine.hashrateValue, 2)} ${machine.hashrateUnit}`, icon: Cpu },
                { k: "Power draw", v: formatPower(machine.powerW), icon: Zap },
                { k: "Efficiency", v: `${formatNumber(machine.efficiency, 2)} ${machine.efficiencyUnit}`, icon: Gauge },
                { k: "Cooling", v: machine.cooling, icon: Snowflake },
                { k: "Algorithm", v: machine.algorithm, icon: BadgeCheck },
                { k: "Payout frequency", v: settings.mining.payoutFrequency, icon: CalendarDays },
              ].map((row) => (
                <div key={row.k} className="bg-white px-4 py-3">
                  <dt className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">
                    <row.icon className="h-3 w-3" /> {row.k}
                  </dt>
                  <dd className="mt-1 text-[13.5px] font-bold text-ink num">{row.v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-line px-4 py-3.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-muted-strong">Fleet utilization</span>
                <span className="font-semibold text-ink num">{util}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e8edf3]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#174b78] to-[#3f8fd4]" style={{ width: `${util}%` }} />
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted-strong">
                Reference price: {formatUsd(coinPrice)} per {machine.coin}. Service fee {settings.rental.serviceFeePct}% is
                added at checkout. Hosting, power, cooling and maintenance are included.
              </p>
            </div>
          </Card>

          <RiskNote>
            Illustrative estimates use the machine&apos;s daily output estimate per {machine.capacityUnit} and the current
            reference coin price. Actual output varies with network difficulty, coin price, pool luck and downtime, and
            may be lower or zero. Read the{" "}
            <Link href="/legal/mining-risk-disclosure" className="font-semibold underline underline-offset-2">
              Mining Risk Disclosure
            </Link>{" "}
            before renting.
          </RiskNote>
        </div>

        {/* Right: form */}
        <Card className="overflow-visible">
          <CardHeader
            title="Configure your contract"
            description={
              machine.availableCapacity > 0
                ? `Choose capacity and term. Up to ${formatNumber(machine.availableCapacity, 2)} ${machine.capacityUnit} is available.`
                : "This machine has no available capacity right now."
            }
            icon={Gauge}
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-[#fafbfd] px-2.5 py-1 text-[11.5px] font-semibold text-ink">
                <Wallet className="h-3.5 w-3.5 text-royal" /> {formatUsd(usd.available)}
              </span>
            }
          />
          <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
            <CheckoutForm
              machine={machine}
              settings={settings}
              usdAvailable={usd.available}
              durations={durations}
              capacities={capacities}
              active={user.status === "active"}
            />
          </div>
        </Card>
      </div>

      <p className="mt-6 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted-strong">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" />
        Contract rental cost is reserved from your USD cash balance and released as the contract runs. Early
        cancellation by you may be subject to the early termination terms in the{" "}
        <Link href="/legal/terms" className="font-semibold underline underline-offset-2">
          Terms of Service
        </Link>
        .
      </p>
    </div>
  );
}
