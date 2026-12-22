import Link from "next/link";
import { ArrowRight, Compass, Cpu, LifeBuoy } from "lucide-react";

import { Logo } from "@/components/logo";
import { buttonClasses } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-midnight text-white">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 0%, rgba(23,75,120,0.55) 0%, transparent 70%), radial-gradient(50% 45% at 85% 100%, rgba(181,138,74,0.28) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo onDark />
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-[13px] font-semibold text-white/85 backdrop-blur transition-colors hover:bg-white/10 hover:text-white"
        >
          Dashboard <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-5 py-16 text-center sm:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-champagne">
          <Compass className="h-3.5 w-3.5" /> Error 404
        </span>
        <p className="mt-6 font-display text-[72px] font-extrabold leading-none tracking-[-0.05em] text-white/90 sm:text-[104px]">
          4<span className="text-champagne">0</span>4
        </p>
        <h1 className="mt-3 font-display text-[26px] font-extrabold tracking-[-0.03em] sm:text-[34px]">
          This route is off the grid
        </h1>
        <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-white/65">
          The page you were looking for doesn&apos;t exist, was moved, or the link is incomplete. Head back to the
          marketplace to browse available mining capacity.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className={buttonClasses("gold", "md")}>
            Back to home <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/machines"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 text-[14px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/10"
          >
            <Cpu className="h-4 w-4" /> Browse machines
          </Link>
        </div>
        <p className="mt-10 flex items-center gap-2 text-[12.5px] text-white/50">
          <LifeBuoy className="h-4 w-4" /> Need a hand? Visit{" "}
          <Link href="/contact" className="font-semibold text-champagne underline underline-offset-2 hover:no-underline">
            Contact support
          </Link>
        </p>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1.5 px-5 py-5 text-[11.5px] text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© 2026 MineCore. All rights reserved.</p>
          <p>Mining outputs are variable and not guaranteed. See the Mining Risk Disclosure.</p>
        </div>
      </footer>
    </div>
  );
}
