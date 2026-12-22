"use client";

import Link from "next/link";
import { useActionState, useId, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Cpu,
  Info,
  Lock,
  Wallet,
} from "lucide-react";

import {
  Alert,
  ButtonLink,
  Checkbox,
  Input,
  buttonClasses,
} from "@/components/ui";
import { SubmitButton } from "@/components/controls";
import { rentMachineAction, type FormState } from "@/lib/actions/customer";
import { formatCoin, formatNumber, formatUsd, cn } from "@/lib/utils";
import { quoteRental } from "@/lib/rental";
import type { Machine, PlatformSettings } from "@/lib/types";

export function CheckoutForm({
  machine,
  settings,
  usdAvailable,
  durations,
  capacities,
  active,
}: {
  machine: Machine;
  settings: PlatformSettings;
  usdAvailable: number;
  durations: number[];
  capacities: number[];
  active: boolean;
}) {
  const uid = useId();
  const coinPrice = settings.coinPrices[machine.coin] ?? 0;
  const effectiveMin = Math.max(machine.minDays, settings.rental.minDurationDays);
  const effectiveMax = Math.min(machine.maxDays, settings.rental.maxDurationDays);

  const defaultCap = capacities.length > 1 ? capacities[Math.min(1, capacities.length - 1)] : (capacities[0] ?? 0);
  const defaultDays = durations.includes(30) ? 30 : (durations[0] ?? effectiveMin);

  const [capacity, setCapacity] = useState<string>(String(defaultCap));
  const [days, setDays] = useState<string>(String(defaultDays));
  const [agree, setAgree] = useState(false);
  const [state, formAction] = useActionState<FormState, FormData>(rentMachineAction, null);

  const capacityNum = Number(capacity);
  const daysNum = Number(days);
  const quote = useMemo(
    () => quoteRental(machine, capacityNum, daysNum, settings, coinPrice),
    [machine, capacityNum, daysNum, settings, coinPrice],
  );

  const shortfall = quote.valid ? Math.max(0, quote.total - usdAvailable) : 0;
  const canAfford = shortfall <= 0.005;
  const fe = state?.fieldErrors ?? {};

  function setCap(value: number) {
    setCapacity(String(value));
  }
  function setTerm(value: number) {
    setDays(String(value));
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="machineId" value={machine.id} />

      {state && !state.ok && state.message && (
        <Alert tone="error" icon={AlertTriangle}>
          {state.message}
          {state.code === "INSUFFICIENT_FUNDS" && (
            <>
              {" "}
              <Link href="/dashboard/deposit" className="font-semibold underline underline-offset-2">
                Deposit funds
              </Link>
            </>
          )}
        </Alert>
      )}

      {/* Capacity */}
      <div>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor={`${uid}-cap`} className="field-label mb-0">
            Mining capacity <span className="text-[#b13232]">*</span>
          </label>
          <span className="text-[12px] text-muted-strong num">
            {formatNumber(machine.availableCapacity, 2)} {machine.capacityUnit} available
          </span>
        </div>
        <div className="mt-2 flex items-stretch gap-2">
          <div className="relative flex-1">
            <Input
              id={`${uid}-cap`}
              name="capacity"
              type="number"
              inputMode="decimal"
              min={0}
              max={machine.availableCapacity}
              step="any"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="pr-20 font-semibold"
              required
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-muted-strong">
              {machine.capacityUnit}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCap(machine.availableCapacity)}
            className={buttonClasses("outline", "md", "shrink-0")}
          >
            Max
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {capacities.map((c) => {
            const selected = Math.abs(Number(capacity) - c) < 1e-9;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCap(c)}
                aria-pressed={selected}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-xl border px-3 text-[12.5px] font-semibold transition-colors num",
                  selected
                    ? "border-royal bg-royal text-white shadow-[0_8px_18px_-12px_rgba(23,75,120,0.8)]"
                    : "border-[#d9e0e8] bg-white text-[#3a4a5d] hover:border-royal/50 hover:text-royal",
                )}
              >
                {formatNumber(c, 2)} {machine.capacityUnit}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-muted-strong">
          Your contract is assigned this share of the machine&apos;s hashrate for the full term.
        </p>
      </div>

      {/* Duration */}
      <div>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor={`${uid}-days`} className="field-label mb-0">
            Contract duration <span className="text-[#b13232]">*</span>
          </label>
          <span className="text-[12px] text-muted-strong num">
            {effectiveMin}–{effectiveMax} days allowed
          </span>
        </div>
        <div className="mt-2 flex items-stretch gap-2">
          <div className="relative flex-1">
            <Input
              id={`${uid}-days`}
              name="days"
              type="number"
              inputMode="numeric"
              min={effectiveMin}
              max={effectiveMax}
              step={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="pr-16 font-semibold"
              required
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-muted-strong">
              days
            </span>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {durations.map((d) => {
            const selected = Number(days) === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setTerm(d)}
                aria-pressed={selected}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-xl border px-3 text-[12.5px] font-semibold transition-colors num",
                  selected
                    ? "border-royal bg-royal text-white shadow-[0_8px_18px_-12px_rgba(23,75,120,0.8)]"
                    : "border-[#d9e0e8] bg-white text-[#3a4a5d] hover:border-royal/50 hover:text-royal",
                )}
              >
                {d} days
              </button>
            );
          })}
        </div>
      </div>

      {/* Quote breakdown */}
      <div className="overflow-hidden rounded-2xl border border-line bg-[#fafbfd]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.08em] text-muted-strong">
            <CircleDollarSign className="h-4 w-4 text-royal" /> Order summary
          </span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted-strong ring-1 ring-inset ring-line num">
            {quote.days > 0 ? `${quote.days} days` : "—"}
          </span>
        </div>
        <dl className="space-y-2.5 px-4 py-4 text-[13.5px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-strong">
              Rental cost
              <span className="block text-[11.5px] text-muted-strong/80 num">
                {formatNumber(quote.capacity, 2)} {machine.capacityUnit} × {formatUsd(machine.pricePerUnitDay)} × {quote.days || 0} days
              </span>
            </dt>
            <dd className="font-semibold text-ink num">{formatUsd(quote.rentalCost)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-strong">Service fee ({settings.rental.serviceFeePct}%)</dt>
            <dd className="font-semibold text-ink num">{formatUsd(quote.serviceFee)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <dt className="font-display text-[15px] font-bold text-ink">Total due today</dt>
            <dd className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink num">{formatUsd(quote.total)}</dd>
          </div>
        </dl>
        <div className="border-t border-dashed border-line bg-white/70 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-strong">
                Est. output over term · illustrative
              </p>
              <p className="mt-1 font-display text-[17px] font-bold text-ink num">
                {formatCoin(quote.estCoin, machine.coin)}
                <span className="ml-1.5 font-sans text-[12.5px] font-medium text-muted-strong">≈ {formatUsd(quote.estUsd)}</span>
              </p>
            </div>
            <span className="mt-0.5 shrink-0 rounded-full border border-[#ecdcbd] bg-[#fbf7ef] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-[#7d5c28]">
              Not guaranteed
            </span>
          </div>
        </div>
      </div>

      {quote.error && (
        <Alert tone="warning" icon={Info}>
          {quote.error}
        </Alert>
      )}

      {/* Balance check */}
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[12.5px] leading-relaxed",
          canAfford ? "border-[#b7e2cd] bg-[#ecf8f2] text-[#0f6a46]" : "border-[#f0d7a8] bg-[#fdf6e9] text-[#7a5410]",
        )}
      >
        {canAfford ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <Wallet className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div>
          {canAfford ? (
            <>
              Available cash balance <strong className="num">{formatUsd(usdAvailable)}</strong> covers this contract.
              After rental: <strong className="num">{formatUsd(Math.max(0, usdAvailable - quote.total))}</strong>.
            </>
          ) : (
            <>
              Available cash balance <strong className="num">{formatUsd(usdAvailable)}</strong>. You need{" "}
              <strong className="num">{formatUsd(shortfall)}</strong> more to start this contract.{" "}
              <Link href="/dashboard/deposit" className="font-semibold underline underline-offset-2">
                Add funds
              </Link>{" "}
              or reduce capacity or duration.
            </>
          )}
        </div>
      </div>

      <div>
        <Checkbox
          name="agree"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          required
          label={
            <>
              I have read and accept the{" "}
              <Link href="/legal/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-royal underline underline-offset-2">
                Terms of Service
              </Link>{" "}
              and the{" "}
              <Link href="/legal/mining-risk-disclosure" target="_blank" rel="noopener noreferrer" className="font-semibold text-royal underline underline-offset-2">
                Mining Risk Disclosure
              </Link>
              . I understand estimated output is illustrative, not guaranteed, and the rental cost is non-refundable
              once the contract starts except where the contract is cancelled by MineCore.
            </>
          }
        />
        {fe.terms && <p className="mt-1.5 text-[12.5px] font-medium text-[#b13232]">{fe.terms}</p>}
      </div>

      {!active ? (
        <Alert tone="warning">Activate your account before starting a rental contract.</Alert>
      ) : canAfford && quote.valid ? (
        <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Reserving capacity…">
          <Lock className="h-4 w-4" /> Reserve capacity · {formatUsd(quote.total)} <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/dashboard/deposit" variant="gold" size="lg" className="flex-1">
            <Wallet className="h-4 w-4" /> Deposit funds
          </ButtonLink>
          <ButtonLink href="/dashboard/machines" variant="outline" size="lg" className="flex-1">
            <Cpu className="h-4 w-4" /> Compare machines
          </ButtonLink>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted-strong">
        <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        The contract starts immediately after reservation. Estimated daily output uses the platform reference price of{" "}
        {formatUsd(coinPrice)} per {machine.coin}. Actual mining output varies with network difficulty, coin price, pool
        luck and downtime.
      </p>
    </form>
  );
}
