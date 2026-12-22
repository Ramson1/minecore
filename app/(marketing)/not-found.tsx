import Link from "next/link";
import { ArrowRight, Compass, Cpu, LifeBuoy } from "lucide-react";

import { buttonClasses } from "@/components/ui";

/**
 * 404 boundary for the marketing route group. Rendered inside
 * app/(marketing)/layout.tsx (SiteHeader + <main id="main"> + SiteFooter), so
 * it must not render its own header/footer and its first section starts at
 * y=0 behind the fixed site header, with PageHero-level top clearance.
 */
export default function MarketingNotFound() {
  return (
    <section className="on-dark relative isolate flex min-h-screen flex-col overflow-hidden bg-midnight text-white">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 0%, rgba(23,75,120,0.55) 0%, transparent 70%), radial-gradient(50% 45% at 85% 100%, rgba(181,138,74,0.28) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-32 sm:px-6 sm:pb-20 sm:pt-40 lg:px-10 lg:pb-24 lg:pt-44">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-champagne">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Error 404
          </span>
          <p className="mt-6 font-display text-[72px] font-extrabold leading-none tracking-[-0.05em] text-white/90 sm:text-[104px]">
            4<span className="text-champagne">0</span>4
          </p>
          <h1 className="mt-3 font-display text-[26px] font-extrabold tracking-[-0.03em] sm:text-[34px]">
            This page is off the grid
          </h1>
          <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-white/65 sm:text-[15.5px]">
            The machine or page you were looking for doesn&apos;t exist, was moved, or the link is incomplete. Head
            back to the marketplace to browse available mining capacity.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/" className={buttonClasses("gold", "md")}>
              Back to home <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/machines"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 text-[14px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/10"
            >
              <Cpu className="h-4 w-4" aria-hidden="true" /> Browse machines
            </Link>
          </div>
          <p className="mt-10 flex flex-wrap items-center gap-2 text-[12.5px] text-white/50">
            <LifeBuoy className="h-4 w-4" aria-hidden="true" /> Need a hand? Visit{" "}
            <Link href="/contact" className="font-semibold text-champagne underline underline-offset-2 hover:no-underline">
              Contact support
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
