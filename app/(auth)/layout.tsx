import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Activity, BadgeCheck, Cpu, Landmark, ShieldCheck, Wallet } from "lucide-react";

import { Logo } from "@/components/logo";
import { RiskNote } from "@/components/ui";
import { Photo, PhotoCaption } from "@/components/visual/photo";

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: "Rent real mining capacity",
    body: "Choose a machine, capacity and term. Hosting, power, cooling and maintenance are handled for you.",
  },
  {
    icon: Wallet,
    title: "One wallet for every contract",
    body: "Deposit crypto or bank transfer, track illustrative output per contract and manage withdrawals in one place.",
  },
  {
    icon: ShieldCheck,
    title: "Reviewed payouts, clear records",
    body: "Withdrawals are reviewed before payout and every account change is logged for your protection.",
  },
];

function AuthFallback() {
  return (
    <div className="w-full" aria-busy="true" aria-label="Loading form">
      <div className="skeleton h-4 w-24" />
      <div className="skeleton mt-4 h-8 w-64" />
      <div className="skeleton mt-3 h-4 w-full" />
      <div className="mt-8 space-y-4">
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-12 w-full" />
      </div>
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="on-dark relative hidden overflow-hidden bg-[#091B2E] lg:flex lg:flex-col lg:justify-between lg:px-10 lg:py-10 xl:px-14">
      {/* Photo at 18% over the midnight gradient, plus two drifting mesh blobs */}
      <div className="absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 opacity-[0.18]">
          <Photo
            photo="auth-network-racks"
            grade="none"
            sizes="(min-width: 1024px) 42vw, 100vw"
            className="object-[60%_50%]"
          />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(9,27,46,0.9)_0%,rgba(16,42,70,0.86)_100%)]" />
        <div className="blob blob-a left-[-12%] top-[16%] h-80 w-80" />
        <div className="blob blob-b bottom-[-10%] right-[-8%] h-72 w-72" />
      </div>

      <div className="relative">
        <div className="glass-chip inline-flex items-center rounded-2xl px-3.5 py-2">
          <Logo onDark />
        </div>
      </div>

      <div className="relative my-10 max-w-md">
        <p className="eyebrow-mono text-champagne">Mining power rental</p>
        <h2 className="mt-5 font-display text-[34px] font-extrabold leading-[1.05] tracking-[-0.035em] text-white xl:text-[40px]">
          Mining power,
          <br />
          <span className="font-serif font-normal italic tracking-[-0.01em] text-champagne">without the hardware</span>
          <br />
          overhead.
        </h2>
        <p className="mt-5 max-w-sm text-[15px] leading-[1.65] text-[#C3CFDD]">
          MineCore owns and operates the fleet. You rent the capacity that fits your plan and track every
          contract from a single, transparent dashboard.
        </p>

        <ul className="mt-8 space-y-4">
          {HIGHLIGHTS.map((h) => (
            <li key={h.title} className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/25 bg-[rgba(217,182,111,0.14)] text-champagne">
                <h.icon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-white">{h.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[#C3CFDD]/80">{h.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative space-y-3">
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-white/60">
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5 text-champagne" aria-hidden="true" /> Reviewed payouts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-champagne" aria-hidden="true" /> Live contract tracking
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5 text-champagne" aria-hidden="true" /> Crypto &amp; bank rails
          </span>
        </div>
        <PhotoCaption onDark>Illustrative · data-centre environment</PhotoCaption>
        <RiskNote onDark className="max-w-md">
          Mining output is variable and not guaranteed. All figures shown in MineCore are illustrative estimates.
        </RiskNote>
      </div>
    </aside>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[42fr_58fr]">
      <BrandPanel />

      <main className="relative flex min-h-screen min-w-0 flex-col bg-white">
        {/* Mobile brand strip */}
        <div className="on-dark relative isolate overflow-hidden bg-[#091B2E] px-5 pb-7 pt-5 lg:hidden">
          <div className="absolute inset-0 -z-10 opacity-[0.18]" aria-hidden="true">
            <Photo photo="auth-network-racks" grade="none" sizes="100vw" />
          </div>
          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgba(9,27,46,0.9)_0%,rgba(16,42,70,0.86)_100%)]"
            aria-hidden="true"
          />
          <div className="blob blob-a left-[-18%] top-[-45%] h-48 w-48" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-3">
            <Logo onDark size="lg" />
            <Link
              href="/"
              className="inline-flex min-h-10 items-center rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[12.5px] font-semibold text-white/85 transition-colors hover:bg-white/[0.14]"
            >
              Back to site
            </Link>
          </div>
          <p className="relative mt-6 font-display text-[24px] font-extrabold leading-[1.06] tracking-[-0.03em] text-white">
            Mining power,{" "}
            <span className="font-serif font-normal italic tracking-[-0.01em] text-champagne">
              without the hardware.
            </span>
          </p>
        </div>

        <div className="relative mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-10 sm:px-6 lg:px-0 lg:py-14">
          <div className="auth-enter">
            <Suspense fallback={<AuthFallback />}>{children}</Suspense>
          </div>
        </div>

        <footer className="mx-auto flex w-full max-w-[440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-6 text-[11.5px] text-muted sm:px-6 lg:px-0">
          <span>&copy; 2026 MineCore Infrastructure Ltd.</span>
          <nav className="flex flex-wrap items-center gap-4" aria-label="Legal">
            <Link href="/how-it-works" className="transition-colors hover:text-ink">
              How it works
            </Link>
            <Link href="/legal/mining-risk-disclosure" className="transition-colors hover:text-ink">
              Mining risk disclosure
            </Link>
            <Link href="/legal/terms" className="transition-colors hover:text-ink">
              Terms
            </Link>
            <Link href="/legal/privacy" className="transition-colors hover:text-ink">
              Privacy
            </Link>
          </nav>
        </footer>
      </main>
    </div>
  );
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <Shell>{children}</Shell>;
}
