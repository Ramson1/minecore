"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, LayoutDashboard, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface HeaderAccount {
  name: string;
  roleLabel: string;
  href: string;
  tone: number;
}

const LINKS = [
  { href: "/machines", label: "Machines" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ account }: { account: HeaderAccount | null }) {
  const pathname = usePathname();
  const [openOnPath, setOpenOnPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const open = openOnPath === pathname;
  const panelRef = useRef<HTMLDivElement>(null);
  const onHome = pathname === "/";

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenOnPath(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (!panelRef.current || panelRef.current.contains(e.target as Node)) return;
      setOpenOnPath(null);
    }
    if (open) {
      document.addEventListener("mousedown", onClickOutside);
    }
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open, panelRef]);

  const transparent = onHome && !scrolled && !open;
  const isActive = (href: string) =>
    pathname === href || pathname === `${href}/` || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <header
      className="on-dark z-[60] px-3 sm:px-4 fixed inset-x-0 top-2"
    >
      <div
        className={cn(
          "mx-auto flex h-14 w-[85%] max-w-[1200px] items-center justify-between gap-3 rounded-full px-3 pl-4 transition-[background-color,border-color,box-shadow] duration-300 sm:px-4",
          transparent ? "border border-transparent bg-transparent" : "glass-nav",
        )}
      >
        <Logo onDark href="/" size="lg" />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={cn(
                "rounded-[10px] px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-150",
                isActive(l.href)
                  ? "bg-white/[0.07] text-champagne"
                  : "text-white/75 hover:bg-white/[0.06] hover:text-white",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {account ? (
            <>
              <Link
                href={account.href}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#d9b66f] px-4 text-[13px] font-semibold text-[#091b2e] transition-colors hover:bg-[#e8cd96] active:bg-[#c9a55c]"
              >
                <LayoutDashboard className="h-4 w-4" />
                {account.roleLabel === "Customer" ? "Dashboard" : "Admin console"}
              </Link>
              <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] py-1 pl-1 pr-3">
                <Avatar name={account.name} tone={account.tone} size="sm" />
                <span className="flex flex-col leading-tight">
                  <span className="max-w-[120px] truncate text-[12.5px] font-semibold text-white">{account.name}</span>
                  <span className="text-[10.5px] text-white/55">{account.roleLabel}</span>
                </span>
              </span>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center rounded-xl px-4 text-[13.5px] font-semibold text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#d9b66f] px-4 text-[13.5px] font-semibold text-[#091b2e] transition-colors hover:bg-[#e8cd96] active:bg-[#c9a55c]"
              >
                Get started
                <ChevronRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpenOnPath(open ? null : pathname)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06] text-white lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div ref={panelRef} id="mobile-menu" className="glass-nav mx-auto mt-2 w-[85%] max-w-[1200px] rounded-[28px] p-3 lg:hidden">
          <nav className="grid gap-0.5" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpenOnPath(null)}
                className={cn(
                  "flex min-h-11 items-center justify-between rounded-xl px-3.5 text-[14.5px] font-medium",
                  isActive(l.href) ? "bg-white/[0.07] text-champagne" : "text-white/80 hover:bg-white/[0.06]",
                )}
              >
                {l.label}
                <ChevronRight className="h-4 w-4 opacity-50" />
              </Link>
            ))}
          </nav>
          <div className="mt-3 grid gap-2 border-t border-white/10 pt-3">
            {account ? (
              <>
                <div className="mb-1 flex items-center gap-2.5 rounded-xl bg-white/[0.05] p-2.5">
                  <Avatar name={account.name} tone={account.tone} size="sm" />
                  <div className="leading-tight">
                    <p className="text-[13px] font-semibold text-white">{account.name}</p>
                    <p className="text-[11px] text-white/55">{account.roleLabel}</p>
                  </div>
                </div>
                <Link
                  href={account.href}
                  onClick={() => setOpenOnPath(null)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#d9b66f] px-4 text-[14px] font-semibold text-[#091b2e]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {account.roleLabel === "Customer" ? "Open dashboard" : "Open admin console"}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpenOnPath(null)}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[14px] font-semibold text-white"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpenOnPath(null)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#d9b66f] text-[14px] font-semibold text-[#091b2e]"
                >
                  Get started
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
