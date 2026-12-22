import Link from "next/link";
import type { ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  ChevronRight,
  CircleDollarSign,
  Cpu,
  Headset,
  Landmark,
  LifeBuoy,
  Package,
  Plus,
  ScrollText,
  Settings,
  ShieldCheck,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Avatar } from "@/components/ui";
import { formatUsd } from "@/lib/utils";

interface QuickAction {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Circle background classes. */
  tone: string;
  /** Icon colour classes. */
  iconTone?: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    href: "/dashboard/deposit",
    label: "Deposit",
    icon: Plus,
    tone: "bg-gradient-to-br from-[#efd8a8] via-[#d9b66f] to-[#b58a4a]",
    iconTone: "text-[#091b2e]",
  },
  {
    href: "/dashboard/withdraw",
    label: "Withdraw",
    icon: Landmark,
    tone: "bg-gradient-to-br from-[#2e6ca3] via-[#174b78] to-[#102a46]",
    iconTone: "text-white",
  },
  {
    href: "/dashboard/machines",
    label: "Rent",
    icon: Cpu,
    tone: "bg-gradient-to-br from-[#5ea6e6] via-[#3f8fd4] to-[#2e6ca3]",
    iconTone: "text-white",
  },
  {
    href: "/dashboard/wallet",
    label: "Wallet",
    icon: Wallet,
    tone: "bg-gradient-to-br from-[#24c48d] via-[#16a36a] to-[#0f7a52]",
    iconTone: "text-white",
  },
];

const SERVICES: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/dashboard/machines", label: "Machines", icon: Cpu },
  { href: "/dashboard/contracts", label: "Contracts", icon: Package },
  { href: "/dashboard/performance", label: "Performance", icon: Activity },
  { href: "/dashboard/transactions", label: "Transactions", icon: ScrollText },
  { href: "/dashboard/deposit", label: "Deposit", icon: CircleDollarSign },
  { href: "/dashboard/withdraw", label: "Withdraw", icon: Landmark },
  { href: "/dashboard/support", label: "Support", icon: LifeBuoy },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export interface MobileDashboardProps {
  firstName: string;
  fullName: string;
  avatarTone: number;
  availableUsd: number;
  lockedUsd: number;
  totalUsd: number;
  todayUsd: number;
  activeContracts: number;
  unread: number;
  latest: {
    description: string;
    signedUsd: string;
    positive: boolean;
  } | null;
  featuredContract: {
    id: string;
    machineName: string;
    code: string;
    daysLeft: number;
    progressPct: number;
  } | null;
  alerts?: ReactNode;
}

export function MobileDashboard({
  firstName,
  fullName,
  avatarTone,
  availableUsd,
  lockedUsd,
  totalUsd,
  todayUsd,
  activeContracts,
  unread,
  latest,
  featuredContract,
  alerts,
}: MobileDashboardProps) {
  return (
    <section className="relative overflow-hidden bg-[var(--mc-bg)] px-4 pb-36 pt-[max(20px,env(safe-area-inset-top))] text-[var(--mc-text)] lg:hidden">
      {/* Ambient brand glow */}
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#174b78]/35 blur-[90px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-24 top-72 h-64 w-64 rounded-full bg-[#b58a4a]/15 blur-[90px]"
        aria-hidden="true"
      />

      <div className="relative">
        {/* Greeting header */}
        <header className="flex items-center justify-between gap-3">
          <Link href="/dashboard/profile" className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-full bg-gradient-to-br from-[#e8cd96] via-[#d9b66f] to-[#174b78] p-[2px]">
              <Avatar name={fullName} tone={avatarTone} size="lg" className="ring-2 ring-[var(--mc-bg)]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[17px] font-bold tracking-[-0.01em] text-[var(--mc-text)]">
                Hi, {firstName}
              </span>
              <span className="block text-[11px] font-medium text-[var(--mc-muted)]">MineCore workspace</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/dashboard/support"
              aria-label="Help and support"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[var(--mc-border)] bg-[var(--mc-card)] text-[var(--mc-text)] shadow-[var(--mc-shadow)] transition-colors active:bg-[var(--mc-card-2)]"
            >
              <Headset className="h-[21px] w-[21px]" strokeWidth={1.8} />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-br from-[#efd8a8] to-[#b58a4a] px-1.5 py-px text-[8.5px] font-bold uppercase leading-tight tracking-wide text-[#091b2e]">
                Help
              </span>
            </Link>
            <Link
              href="/dashboard/notifications"
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[var(--mc-border)] bg-[var(--mc-card)] text-[var(--mc-text)] shadow-[var(--mc-shadow)] transition-colors active:bg-[var(--mc-card-2)]"
            >
              <Bell className="h-[21px] w-[21px]" strokeWidth={1.8} />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#e8cd96] to-[#b58a4a] px-1 text-[9.5px] font-extrabold leading-none text-[#091b2e] shadow-[0_6px_14px_-6px_rgba(181,138,74,0.9)] num">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          </div>
        </header>

        {alerts ? <div className="mt-4 space-y-3">{alerts}</div> : null}

        {/* Wallet card — brand gold in both themes */}
        <div className="relative mt-5 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#f0dbaa] via-[#d9b66f] to-[#b0853f] p-4 text-[#091b2e] shadow-[0_28px_56px_-26px_rgba(181,138,74,0.85)]">
          <div
            className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-white/40 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#091b2e]/80">
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
                  Available
                </p>
                <p className="mt-1.5 font-display text-[32px] font-extrabold leading-none tracking-[-0.025em] num">
                  {formatUsd(availableUsd)}
                </p>
                <p className="mt-2 text-[11.5px] font-medium text-[#091b2e]/70 num">
                  Total {formatUsd(totalUsd)} · Locked {formatUsd(lockedUsd)}
                </p>
              </div>
              <Link
                href="/dashboard/deposit"
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#091b2e]/15 bg-white/40 px-4 text-[13px] font-bold text-[#091b2e] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] backdrop-blur-md transition-colors hover:bg-white/55"
              >
                <Plus className="h-4 w-4" strokeWidth={2.4} />
                Add Money
              </Link>
            </div>

            <div className="mt-4 flex items-end justify-between gap-2 border-t border-[#091b2e]/15 pt-3">
              <div>
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#091b2e]/60">
                  Est. output today
                </p>
                <p className="mt-1 font-display text-[19px] font-extrabold leading-none num">
                  {formatUsd(todayUsd)}
                </p>
              </div>
              <Link
                href="/dashboard/wallet"
                className="inline-flex items-center gap-0.5 text-[12.5px] font-bold text-[#091b2e]"
              >
                Wallet <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
              </Link>
            </div>
          </div>
        </div>

        {/* Latest transaction */}
        <Link
          href="/dashboard/transactions"
          className="mt-2.5 flex items-center gap-2.5 rounded-[22px] border border-[var(--mc-border)] bg-[var(--mc-card)] px-3.5 py-3 shadow-[var(--mc-shadow)] transition-colors active:bg-[var(--mc-card-2)]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#16a36a]/15 text-[#16a36a]">
            <BadgeCheck className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[var(--mc-text)]">
            {latest ? latest.description : "No transactions yet"}
          </span>
          {latest && (
            <span
              className={
                latest.positive
                  ? "shrink-0 text-[12px] font-bold text-[#16a36a] num"
                  : "shrink-0 text-[12px] font-bold text-[var(--mc-accent-text)] num"
              }
            >
              {latest.signedUsd}
            </span>
          )}
          <span className="flex shrink-0 items-center gap-0.5 text-[11.5px] font-semibold text-[var(--mc-muted)]">
            Transactions
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
        </Link>

        {/* Output strip */}
        <Link
          href="/dashboard/performance"
          className="mt-2.5 flex items-center gap-2.5 rounded-[22px] border border-[var(--mc-border)] bg-[var(--mc-card)] px-3.5 py-3.5 shadow-[var(--mc-shadow)] transition-colors active:bg-[var(--mc-card-2)]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d9b66f]/15 text-[var(--mc-accent-text)]">
            <TrendingUp className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[var(--mc-text)]">
            Est. mining output · {activeContracts} active contract{activeContracts === 1 ? "" : "s"}
          </span>
          <span className="shrink-0 font-display text-[14px] font-bold text-[var(--mc-accent-text)] num">
            {formatUsd(todayUsd)}
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--mc-muted)]" strokeWidth={2.2} />
        </Link>

        {/* Quick actions */}
        <div className="mt-3 rounded-[26px] border border-[var(--mc-border)] bg-[var(--mc-card)] p-3 shadow-[var(--mc-shadow)]">
          <div className="grid grid-cols-4 gap-1.5">
            {QUICK_ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.href}
                  href={a.href}
                  className="flex flex-col items-center gap-2 rounded-2xl px-1 py-2 transition-colors active:bg-[var(--mc-card-2)]"
                >
                  <span
                    className={`flex h-[52px] w-[52px] items-center justify-center rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_12px_22px_-12px_rgba(0,0,0,0.45)] ${a.tone} ${a.iconTone ?? "text-white"}`}
                  >
                    <Icon className="h-[22px] w-[22px]" strokeWidth={2.1} />
                  </span>
                  <span className="text-[11.5px] font-semibold text-[var(--mc-text)]">{a.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Services grid */}
        <div className="mt-3 rounded-[26px] border border-[var(--mc-border)] bg-[var(--mc-card)] p-3.5 shadow-[var(--mc-shadow)]">
          <div className="grid grid-cols-4 gap-x-2 gap-y-4">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.label}
                  href={s.href}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition-colors"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--mc-border)] bg-[var(--mc-tile)] text-[var(--mc-icon)] transition-colors group-active:border-[#d9b66f]/40">
                    <Icon className="h-[21px] w-[21px]" strokeWidth={1.8} />
                  </span>
                  <span className="text-[10.5px] font-medium leading-tight text-[var(--mc-muted)]">{s.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Featured contract / start renting — midnight brand panel in both themes */}
        <div className="on-dark relative mt-3 overflow-hidden rounded-[26px] border border-[#d9b66f]/25 bg-[linear-gradient(135deg,rgba(23,75,120,0.55)_0%,rgba(9,27,46,0.92)_62%,rgba(6,18,32,0.96)_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div
            className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#d9b66f]/25 blur-[50px]"
            aria-hidden="true"
          />
          <div className="relative">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-champagne">
              {featuredContract ? "Active contract" : "Get started"}
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-display text-[15.5px] font-bold tracking-[-0.01em] text-white">
                  {featuredContract ? featuredContract.machineName : "Start renting capacity"}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-white/65">
                  {featuredContract
                    ? `${featuredContract.code} · ${featuredContract.daysLeft} day${featuredContract.daysLeft === 1 ? "" : "s"} left · ${featuredContract.progressPct}% complete`
                    : "Rent hashrate from active machines and track estimated output from this dashboard."}
                </p>
              </div>
              <Link
                href={featuredContract ? `/dashboard/contracts/${featuredContract.id}` : "/dashboard/machines"}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-br from-[#efd8a8] via-[#d9b66f] to-[#b58a4a] px-5 text-[13px] font-extrabold text-[#091b2e] shadow-[0_14px_26px_-14px_rgba(181,138,74,0.95)] active:scale-[0.97]"
              >
                {featuredContract ? "View" : "GO"}
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.4} />
              </Link>
            </div>
            {featuredContract && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.1]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e8cd96] to-[#b58a4a]"
                  style={{ width: `${Math.min(100, Math.max(0, featuredContract.progressPct))}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Risk note */}
        <p className="mt-4 px-1 text-center text-[11px] leading-relaxed text-[var(--mc-muted)]">
          Output figures are illustrative estimates and not guaranteed.{" "}
          <Link
            href="/legal/mining-risk-disclosure"
            className="font-semibold text-[var(--mc-accent-text)] underline underline-offset-2"
          >
            Mining Risk Disclosure
          </Link>
        </p>
      </div>
    </section>
  );
}
