"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  CircleDollarSign,
  ClipboardList,
  Coins,
  Cpu,
  FileClock,
  FileText,
  Gauge,
  Headset,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  ScrollText,
  Settings,
  ShieldCheck,
  ShieldHalf,
  Sparkles,
  UserCog,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { SidebarThemeSwitch } from "@/components/theme/sidebar-theme-switch";
import { Avatar } from "@/components/ui";
import { logoutAction } from "@/lib/actions/auth";
import { roleLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: string;
  roleDisplay: string;
  scopeLabel: string;
  tone: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  permission?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const CUSTOMER_NAV: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/machines", label: "Marketplace", icon: Cpu },
      { href: "/dashboard/contracts", label: "My contracts", icon: Package },
      { href: "/dashboard/performance", label: "Performance", icon: Activity },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
      { href: "/dashboard/deposit", label: "Deposit", icon: CircleDollarSign },
      { href: "/dashboard/withdraw", label: "Withdraw", icon: Landmark },
      { href: "/dashboard/transactions", label: "Transactions", icon: ScrollText },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
      { href: "/dashboard/profile", label: "Profile", icon: Settings },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
      { href: "/dashboard/support", label: "Support", icon: LifeBuoy },
    ],
  },
];

const ADMIN_NAV: Array<NavGroup & { items: Array<NavItem & { permission?: string }> }> = [
  {
    label: "Console",
    items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "Customers",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users, permission: "customers.view" },
      { href: "/admin/support", label: "Support tickets", icon: Headset, permission: "support.view" },
      { href: "/admin/notifications", label: "Notifications", icon: Bell, permission: "notifications.send" },
    ],
  },
  {
    label: "Mining fleet",
    items: [
      { href: "/admin/machines", label: "Machines", icon: Cpu, permission: "machines.view" },
      { href: "/admin/contracts", label: "Contracts", icon: Package, permission: "contracts.view" },
      { href: "/admin/operations", label: "Operations", icon: Gauge, permission: "operations.view" },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/admin/deposits", label: "Deposits", icon: Coins, permission: "deposits.view" },
      { href: "/admin/withdrawals", label: "Withdrawals", icon: Landmark, permission: "withdrawals.view" },
      { href: "/admin/reports", label: "Financial reports", icon: CircleDollarSign, permission: "finance.view" },
    ],
  },
  {
    label: "Governance",
    items: [
      { href: "/admin/activity", label: "Activity logs", icon: FileClock, permission: "logs.view" },
      { href: "/admin/audit", label: "Audit trail", icon: ShieldHalf, permission: "audit.view" },
      { href: "/admin/security", label: "Security", icon: ShieldCheck, permission: "security.view" },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/users", label: "Admin users", icon: UserCog, permission: "admins.manage" },
      { href: "/admin/roles", label: "Roles & permissions", icon: BadgeCheck, permission: "roles.manage" },
      { href: "/admin/settings", label: "System settings", icon: Settings, permission: "settings.view" },
    ],
  },
];

const CUSTOMER_BOTTOM: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/machines", label: "Rent", icon: Cpu },
  { href: "/dashboard/contracts", label: "Contracts", icon: Package },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/profile", label: "Profile", icon: Settings },
];

const ADMIN_BOTTOM: Array<NavItem & { permission?: string }> = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/customers", label: "Customers", icon: Users, permission: "customers.view" },
  { href: "/admin/deposits", label: "Deposits", icon: Coins, permission: "deposits.view" },
  { href: "/admin/withdrawals", label: "Payouts", icon: Landmark, permission: "withdrawals.view" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.view" },
];

function isActive(pathname: string, item: { href: string; exact?: boolean }) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavLink({
  item,
  pathname,
  badge,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  badge?: number;
  onNavigate?: () => void;
}) {
  const active = isActive(pathname, item);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium transition-all",
        active
          ? "bg-[var(--mc-side-active-bg)] text-[var(--mc-side-active-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          : "text-[var(--mc-side-text-2)] hover:bg-[var(--mc-side-hover)] hover:text-[var(--mc-side-text)]",
      )}
    >
      {active && (
        <span
          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-[#e7c98a] to-[#b58a4a]"
          aria-hidden="true"
        />
      )}
      <Icon
        className={cn(
          "h-[17px] w-[17px] shrink-0",
          active
            ? "text-[var(--mc-side-active-icon)]"
            : "text-[var(--mc-side-faint)] group-hover:text-[var(--mc-side-text)]",
        )}
        strokeWidth={1.9}
      />
      <span className="truncate">{item.label}</span>
      {typeof badge === "number" && badge > 0 && (
        <span className="ml-auto rounded-full bg-[var(--mc-side-badge-bg)] px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-[var(--mc-side-badge-fg)] ring-1 ring-inset ring-[var(--mc-side-badge-ring)] num">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

function SidebarBody({
  variant,
  user,
  groups,
  pathname,
  badges,
  demo,
  onNavigate,
}: {
  variant: "customer" | "admin";
  user: ShellUser;
  groups: NavGroup[];
  pathname: string;
  badges: Record<string, number>;
  demo: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-[84px] items-center justify-between border-b border-[var(--mc-side-border)] px-5">
        <Logo
          onDark
          size="2xl"
          className="mc-side-logo"
          href={variant === "customer" ? "/dashboard" : "/admin"}
        />
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mc-side-card-border)] bg-[var(--mc-side-close-bg)] text-[var(--mc-side-close-fg)]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="px-4 pb-4 pt-4">
        <div className="rounded-2xl border border-[var(--mc-side-card-border)] bg-[var(--mc-side-card)] px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[var(--mc-side-accent)]">
              {variant === "customer" ? "Customer workspace" : "Admin console"}
            </span>
            {demo && (
              <span className="rounded-full border border-[var(--mc-side-card-border)] bg-[var(--mc-side-card)] px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[var(--mc-side-muted)]">
                Demo
              </span>
            )}
          </div>
          <p className="mt-1.5 truncate text-[12.5px] font-semibold text-[var(--mc-side-text)]">{user.scopeLabel}</p>
          {variant === "admin" && (
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-[var(--mc-side-muted)]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6ff0b0]" /> {user.roleDisplay}
            </p>
          )}
        </div>
      </div>

      <nav
        className="scroll-slim-dark min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-4"
        aria-label={variant === "customer" ? "Dashboard navigation" : "Admin navigation"}
      >
        {groups.map((g) => (
          <div key={g.label}>
            <p className="mb-1.5 px-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[var(--mc-side-faint)]">
              {g.label}
            </p>
            <div className="space-y-0.5">
              {g.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  badge={badges[item.href]}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}

        <div className="border-t border-[var(--mc-side-border)] pt-4">
          <p className="mb-1.5 px-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[var(--mc-side-faint)]">
            MineCore
          </p>
          <div className="space-y-0.5">
            <Link
              href="/machines"
              onClick={onNavigate}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium text-[var(--mc-side-muted)] transition-colors hover:bg-[var(--mc-side-hover)] hover:text-[var(--mc-side-text)]"
            >
              <Sparkles className="h-[17px] w-[17px] text-[var(--mc-side-faint)]" strokeWidth={1.9} />
              Public marketplace
              <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-50" />
            </Link>
            <Link
              href="/legal/mining-risk-disclosure"
              onClick={onNavigate}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium text-[var(--mc-side-muted)] transition-colors hover:bg-[var(--mc-side-hover)] hover:text-[var(--mc-side-text)]"
            >
              <FileText className="h-[17px] w-[17px] text-[var(--mc-side-faint)]" strokeWidth={1.9} />
              Help &amp; risk disclosure
              <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-50" />
            </Link>
          </div>
        </div>
      </nav>

      <SidebarThemeSwitch />

      <div className="border-t border-[var(--mc-side-border)] p-3.5">
        <div className="flex items-center gap-3 rounded-2xl bg-[var(--mc-side-card)] p-2.5">
          <Avatar name={user.name} tone={user.tone} size="md" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-semibold text-[var(--mc-side-text)]">{user.name}</p>
            <p className="truncate text-[11px] text-[var(--mc-side-muted)]">
              {variant === "admin" ? user.roleDisplay : user.email}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--mc-side-muted)] transition-colors hover:bg-[var(--mc-side-hover)] hover:text-[var(--mc-side-text)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  variant = "customer",
  user,
  permissions = [],
  badges = {},
  demo = false,
  children,
}: {
  variant?: "customer" | "admin";
  user: ShellUser;
  permissions?: string[];
  badges?: Record<string, number>;
  demo?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenPath(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const allow = (p?: string) => !p || permissions.includes(p);
  const adminGroups: NavGroup[] = ADMIN_NAV.map((g) => ({
    label: g.label,
    items: g.items
      .filter((i) => allow(i.permission))
      .map((i) => ({ href: i.href, label: i.label, icon: i.icon, exact: i.exact })),
  })).filter((g) => g.items.length > 0);

  const groups = variant === "customer" ? CUSTOMER_NAV : adminGroups;
  const bottom = (variant === "customer" ? CUSTOMER_BOTTOM : ADMIN_BOTTOM.filter((i) => allow(i.permission))).slice(
    0,
    5,
  );
  const notificationsHref = variant === "customer" ? "/dashboard/notifications" : "/admin/notifications";
  const unread = badges[notificationsHref] ?? 0;
  const homeHref = variant === "customer" ? "/dashboard" : "/admin";
  const mobileDarkHome = variant === "customer" && pathname === "/dashboard";

  return (
    <div className="mc-customer min-h-screen bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy"
      >
        Skip to content
      </a>

      {/* Fixed desktop sidebar — midnight, champagne active */}
      <aside className="mc-sidebar on-dark fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col overflow-hidden rounded-r-[28px] border-r border-[var(--mc-side-border)] bg-[var(--mc-side-bg)] lg:flex">
        <div className="mc-side-deco pointer-events-none absolute inset-0 bg-line-grid opacity-30" aria-hidden="true" />
        <div
          className="mc-side-deco pointer-events-none absolute -left-16 top-24 h-56 w-56 rounded-full bg-[#174b78]/35 blur-[90px]"
          aria-hidden="true"
        />
        <div
          className="mc-side-deco pointer-events-none absolute bottom-0 right-0 h-48 w-48 rounded-full bg-[#b58a4a]/10 blur-[80px]"
          aria-hidden="true"
        />
        <div className="relative flex h-full min-h-0 flex-col">
          <SidebarBody variant={variant} user={user} groups={groups} pathname={pathname} badges={badges} demo={demo} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setOpenPath(null)}
            className="absolute inset-0 bg-[#050f1c]/65 backdrop-blur-sm"
          />
          <div className="mc-sidebar on-dark absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col overflow-hidden rounded-r-[28px] border-r border-[var(--mc-side-border)] bg-[var(--mc-side-bg)] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
            <div className="mc-side-deco pointer-events-none absolute inset-0 bg-line-grid opacity-30" aria-hidden="true" />
            <div className="relative flex h-full min-h-0 flex-col">
              <SidebarBody
                variant={variant}
                user={user}
                groups={groups}
                pathname={pathname}
                badges={badges}
                demo={demo}
                onNavigate={() => setOpenPath(null)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="lg:pl-[248px]">
        {/* Top bar — white / 95, 64px */}
        <header
          className={cn(
            "mc-topbar sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85",
            mobileDarkHome && "hidden lg:block",
          )}
        >
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setOpenPath(pathname)}
                aria-label="Open navigation menu"
                aria-expanded={open}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:bg-[#f3f6fa] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Logo href={homeHref} compact size="xl" ariaLabel="MineCore home" className="lg:hidden" />
              <div className="hidden min-w-0 lg:block">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-goldink">
                  {variant === "customer" ? "Customer dashboard" : "Administration"}
                </p>
                <p className="truncate text-[14px] font-bold tracking-[-0.01em] text-ink">{user.scopeLabel}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {variant === "customer" && (
                <Link
                  href="/dashboard/machines"
                  className="hidden min-h-10 items-center gap-1.5 rounded-xl bg-[#B58A4A] px-3.5 text-[12.5px] font-bold text-[#0b1c30] shadow-[0_8px_18px_-12px_rgba(181,138,74,0.9)] transition hover:bg-[#c49c55] sm:inline-flex"
                >
                  <Cpu className="h-3.5 w-3.5" /> Rent capacity
                </Link>
              )}
              {variant === "admin" && permissions.includes("deposits.view") && (
                <Link
                  href="/admin/deposits"
                  className="hidden min-h-10 items-center gap-1.5 rounded-xl bg-[#B58A4A] px-3.5 text-[12.5px] font-bold text-[#0b1c30] shadow-[0_8px_18px_-12px_rgba(181,138,74,0.9)] transition hover:bg-[#c49c55] sm:inline-flex"
                >
                  <ClipboardList className="h-3.5 w-3.5" /> Review queue
                </Link>
              )}

              <div className="hidden items-center gap-2 rounded-xl border border-line bg-[#f8fafc] px-3 py-1.5 md:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eef3f8] text-royal">
                  {variant === "admin" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Wallet className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="leading-tight">
                  <p className="text-[11.5px] font-semibold text-ink">{user.roleDisplay}</p>
                  <p className="text-[10px] text-muted">{roleLabel(user.role)}</p>
                </div>
              </div>

              <Link
                href={notificationsHref}
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-2 transition hover:bg-[#f3f6fa] hover:text-ink"
              >
                <Bell className="h-[17px] w-[17px]" />
                {unread > 0 && (
                  <span
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#D9B66F] ring-2 ring-white"
                    aria-hidden="true"
                  />
                )}
              </Link>

              <div className="flex items-center gap-2 rounded-xl border border-line bg-[#f8fafc] py-1 pl-1 pr-1 sm:pr-2.5">
                <Avatar name={user.name} tone={user.tone} size="sm" />
                <div className="hidden leading-tight sm:block">
                  <p className="max-w-[120px] truncate text-[12.5px] font-semibold text-ink">{user.name}</p>
                  <p className="text-[10px] text-muted">{variant === "admin" ? "Administrator" : "Verified workspace"}</p>
                </div>
                <form action={logoutAction} className="sm:hidden">
                  <button
                    type="submit"
                    aria-label="Sign out"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-[#eef3f8] hover:text-ink"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </header>

        <main
          className={cn(
            "mx-auto w-full max-w-[1480px] lg:px-8 lg:pb-12 lg:pt-6",
            mobileDarkHome ? "px-0 pb-0 pt-0" : "px-4 pb-28 pt-5 sm:px-6 sm:pt-6",
          )}
        >
          <div className="lc-anim">{children}</div>
        </main>
      </div>

      {/* Floating mobile bottom pill — liquid glass */}
      <nav
        aria-label={variant === "customer" ? "Quick navigation" : "Admin quick navigation"}
        className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="liquid-glass mx-auto flex max-w-md items-stretch justify-between gap-1 rounded-full p-1.5">
          {bottom.map((item) => {
            const active = isActive(pathname, item);
            const Icon = item.icon;
            const badge = badges[item.href];
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10.5px] transition-[color,background-color,box-shadow] duration-200",
                  active
                    ? "liquid-glass-item font-bold text-[#091b2e]"
                    : "font-semibold text-[#091b2e]/55 hover:text-[#091b2e]/80",
                )}
              >
                <Icon
                  className="h-[20px] w-[20px]"
                  strokeWidth={active ? 2.2 : 1.8}
                  aria-hidden="true"
                />
                <span className="max-w-full truncate leading-none">{item.label}</span>
                {typeof badge === "number" && badge > 0 && (
                  <span className="absolute right-1.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-br from-[#e8cd96] to-[#b58a4a] px-1 text-[9px] font-extrabold leading-none text-[#091b2e] num">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loading skeleton matching the shell chrome                          */
/* ------------------------------------------------------------------ */

export function AppShellSkeleton({ variant = "customer" }: { variant?: "customer" | "admin" }) {
  return (
    <div
      className="mc-customer min-h-screen bg-canvas"
      aria-busy="true"
      aria-label="Loading workspace"
    >
      <aside className="mc-sidebar on-dark fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col gap-5 rounded-r-[28px] border-r border-[var(--mc-side-border)] bg-[var(--mc-side-bg)] p-5 lg:flex">
        <div className="skeleton-dark h-10 w-36" />
        <div className="skeleton-dark h-20 w-full rounded-2xl" />
        <div className="space-y-2.5">
          <div className="skeleton-dark h-3 w-20" />
          <div className="skeleton-dark h-10 w-full rounded-xl" />
          <div className="skeleton-dark h-10 w-full rounded-xl" />
          <div className="skeleton-dark h-10 w-full rounded-xl" />
          <div className="skeleton-dark h-10 w-full rounded-xl" />
        </div>
        <div className="mt-auto skeleton-dark h-14 w-full rounded-2xl" />
      </aside>
      <div className="lg:pl-[248px]">
        <div className="flex h-16 items-center justify-between border-b border-line bg-white px-4 sm:px-6 lg:px-8">
          <div className="skeleton h-5 w-44" />
          <div className="flex items-center gap-2.5">
            <div className="skeleton h-10 w-10 rounded-xl" />
            <div className="skeleton h-10 w-32 rounded-xl" />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1480px] px-4 pt-6 sm:px-6 lg:px-8">
          <div className="skeleton h-8 w-56" />
          <div className="mt-2 skeleton h-4 w-80 max-w-full" />
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="skeleton h-28" />
            <div className="skeleton h-28" />
            <div className="skeleton h-28" />
            <div className="skeleton h-28" />
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="skeleton h-72 lg:col-span-2" />
            <div className="skeleton h-72" />
          </div>
        </div>
      </div>
      {variant === "admin" && <span className="sr-only">Loading administrator console</span>}
    </div>
  );
}
