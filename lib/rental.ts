import type { Machine, PlatformSettings } from "./types";
import { clamp } from "./utils";

export interface RentalQuote {
  capacity: number;
  days: number;
  pricePerUnitDay: number;
  rentalCost: number;
  serviceFee: number;
  total: number;
  /** Illustrative estimated gross mining output for the selected capacity & term. */
  estCoin: number;
  estUsd: number;
  estDailyUsd: number;
  valid: boolean;
  error: string | null;
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function quoteRental(
  machine: Machine,
  capacityInput: number,
  daysInput: number,
  settings: PlatformSettings,
  coinPrice: number,
): RentalQuote {
  const capacity = Number.isFinite(capacityInput) ? capacityInput : 0;
  const days = Number.isFinite(daysInput) ? Math.round(daysInput) : 0;

  let error: string | null = null;
  if (machine.status !== "active") error = "This machine is not currently accepting new contracts.";
  else if (machine.availableCapacity <= 0) error = "This machine has no available capacity right now.";
  else if (capacity <= 0) error = "Enter the mining capacity you want to rent.";
  else if (capacity > machine.availableCapacity) error = `Only ${machine.availableCapacity} ${machine.capacityUnit} is currently available.`;
  else if (days < Math.max(machine.minDays, settings.rental.minDurationDays)) error = `Minimum contract duration is ${Math.max(machine.minDays, settings.rental.minDurationDays)} days.`;
  else if (days > Math.min(machine.maxDays, settings.rental.maxDurationDays)) error = `Maximum contract duration is ${Math.min(machine.maxDays, settings.rental.maxDurationDays)} days.`;

  const rentalCost = round2(capacity * machine.pricePerUnitDay * days);
  const serviceFee = round2(rentalCost * (settings.rental.serviceFeePct / 100));
  const total = round2(rentalCost + serviceFee);
  const estCoin = capacity * machine.estDailyPerUnitCoin * days;
  const estUsd = estCoin * coinPrice;

  return {
    capacity,
    days,
    pricePerUnitDay: machine.pricePerUnitDay,
    rentalCost,
    serviceFee,
    total,
    estCoin,
    estUsd,
    estDailyUsd: capacity * machine.estDailyPerUnitCoin * coinPrice,
    valid: error === null,
    error,
  };
}

export function durationOptions(machine: Machine, settings: PlatformSettings): number[] {
  const min = Math.max(machine.minDays, settings.rental.minDurationDays);
  const max = Math.min(machine.maxDays, settings.rental.maxDurationDays);
  const base = [7, 14, 30, 60, 90, 120, 180, 240, 365];
  const options = new Set<number>();
  if (min <= max) options.add(min);
  for (const d of base) {
    if (d >= min && d <= max) options.add(d);
  }
  options.add(max);
  return [...options].sort((a, b) => a - b).slice(0, 6);
}

export function suggestedCapacities(machine: Machine): number[] {
  const avail = machine.availableCapacity;
  if (avail <= 0) return [0];
  const fractions = [0.25, 0.5, 0.75, 1];
  const set = new Set<number>();
  for (const f of fractions) {
    const v = avail * f;
    const rounded = v >= 10 ? Math.floor(v) : Math.round(v * 100) / 100;
    if (rounded > 0) set.add(rounded);
  }
  return [...set].sort((a, b) => a - b);
}

export function clampCapacity(machine: Machine, value: number) {
  return clamp(value, 0, machine.availableCapacity);
}
