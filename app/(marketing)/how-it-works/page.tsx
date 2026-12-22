import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Cpu,
  FileCheck2,
  LifeBuoy,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { ButtonLink, RiskNote, SectionHeading } from "@/components/ui";
import { CtaBand } from "@/components/visual/cta-band";
import { PageHero } from "@/components/visual/page-hero";
import { Reveal } from "@/components/visual/reveal";
import { ScrollRule } from "@/components/scroll/scroll-fx";
import { getSettings } from "@/lib/repo";
import { formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Understand how MineCore mining capacity rental works: choose a machine and capacity, fund your wallet, activate a fixed-term contract, track estimated output and request withdrawals.",
  alternates: { canonical: "/how-it-works" },
};

const STEPS = [
  {
    n: "01",
    icon: Cpu,
    title: "Choose a machine and capacity",
    body: "Browse the managed fleet and compare hashrate, power draw, efficiency and rental price. Each machine page shows live availability and the contract term range. Pick how much of the machine's capacity you want and for how many days.",
    detail: "Pricing is per capacity unit per day. The checkout screen itemises rental cost and the service fee before you confirm.",
  },
  {
    n: "02",
    icon: Wallet,
    title: "Fund your MineCore wallet",
    body: "Deposits are made by crypto transfer or bank transfer. Crypto deposits show the network, address and required confirmations. Bank deposits include a unique payment reference.",
    detail: "Every deposit is reviewed and confirmed by our team before it is credited to your available balance. You can track the status of each request in your wallet.",
  },
  {
    n: "03",
    icon: FileCheck2,
    title: "Activate a fixed-term contract",
    body: "At checkout the total cost is reserved from your available cash balance and the contract starts immediately. The machine's availability updates, and you can follow the contract from your dashboard.",
    detail: "Terms are fixed for the duration you choose. Read the Terms and the Mining Risk Disclosure before confirming.",
  },
  {
    n: "04",
    icon: BarChart3,
    title: "Track estimated output",
    body: "Your dashboard shows the contract's accumulated output, daily history and progress through its term. All output figures are estimates based on network conditions and machine performance - they are not guaranteed.",
    detail: "Mining difficulty, coin prices, pool luck and downtime all affect actual output. Estimates can move in either direction, including to zero.",
  },
  {
    n: "05",
    icon: CircleDollarSign,
    title: "Request a withdrawal",
    body: "Once your identity checks are complete, request a withdrawal to a crypto address or saved bank account. Withdrawals are reviewed before payout and may be held for additional verification.",
    detail: "Crypto withdrawals carry a network fee and bank withdrawals a flat processing fee, shown before you confirm. Approved payouts are recorded with a payout reference.",
  },
];

export default async function HowItWorksPage() {
  await io();
  const settings = getSettings();
  const exampleFee = settings.rental.serviceFeePct;

  return (
    <>
      <PageHero
        photo="facility-data-hall-blue"
        eyebrow="How MineCore works"
        title="From machine selection to payout,"
        accent="in one clear flow."
        description="MineCore is a mining power rental platform. We own and operate the hardware, and you rent a portion of its capacity for a fixed term. Here is exactly what happens at each stage - including the parts that are uncertain."
        actions={
          <>
            <ButtonLink href="/machines" variant="gold" size="lg">
              Browse machines <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/register" variant="dark" size="lg">
              Open an account
            </ButtonLink>
          </>
        }
      />

      {/* Five stages */}
      <section className="bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
          <Reveal>
            <SectionHeading
              eyebrow="The flow"
              title="Five stages, one dashboard."
              description="Every stage is visible in your account, from the itemised checkout to withdrawal status. The note beside each step flags what is fixed and what is not."
            />
          </Reveal>
          <ScrollRule className="mt-6 mb-8" />

          <ol className="mt-9 space-y-4">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 60}>
                <article className="grid gap-5 rounded-2xl border border-line bg-white p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
                  <div className="flex items-center gap-4 lg:col-span-3 lg:flex-col lg:items-start lg:gap-3">
                    <span className="font-display text-[40px] font-extrabold leading-none tracking-[-0.04em] text-[#e3d3b4] num">
                      {s.n}
                    </span>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102a46] text-champagne">
                      <s.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  </div>
                  <div className="lg:col-span-5">
                    <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink sm:text-[22px]">
                      {s.title}
                    </h2>
                    <p className="mt-2.5 text-[14.5px] leading-[1.65] text-ink-2">{s.body}</p>
                  </div>
                  <div className="rounded-xl border border-[#ecdcbd] bg-[#fbf7ef] p-4 text-[13px] leading-relaxed text-[#5c4720] lg:col-span-4">
                    <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-goldink">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Good to know
                    </p>
                    {s.detail}
                  </div>
                </article>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Transparent costs */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
          <Reveal>
            <SectionHeading
              eyebrow="Transparent costs"
              title="What you pay, and what is never guaranteed"
              description="A rental has two cost components and one uncertain outcome. We keep them separate so you always know what is fixed and what is variable."
            />
          </Reveal>
          <div className="mt-9 grid gap-5 lg:grid-cols-3">
            {[
              {
                icon: Calculator,
                tile: "bg-[#eef3f8] text-royal",
                title: "Rental cost",
                body: "Capacity × price per capacity unit per day × contract days. Fixed when you confirm the contract.",
              },
              {
                icon: CircleDollarSign,
                tile: "bg-[#f7efe0] text-goldink",
                title: "Service fee",
                body: `Currently ${exampleFee}% of the rental cost, itemised at checkout. It covers hosting, power, cooling, maintenance and platform operations.`,
              },
              {
                icon: BarChart3,
                tile: "bg-[#fbf3e4] text-goldink",
                title: "Estimated output - not guaranteed",
                body: "Projections depend on network difficulty, coin price and uptime. Your dashboard shows estimates and accumulated output, never a promised return.",
              },
            ].map((c, i) => (
              <Reveal key={c.title} delay={i * 70}>
                <article className="card-lift h-full rounded-2xl border border-line bg-white p-6 hover:border-[#cfdae6]">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.tile}`}>
                    <c.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-[18px] font-bold tracking-[-0.015em] text-ink">{c.title}</h3>
                  <p className="mt-2 text-[14px] leading-[1.65] text-ink-2">{c.body}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <Reveal>
              <div className="h-full rounded-2xl border border-line bg-white p-5 sm:p-6">
                <p className="eyebrow-mono text-goldink">Live settings</p>
                <h3 className="h-sub mt-2.5 text-ink">Fees and limits at a glance</h3>
                <dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {[
                    ["Minimum crypto deposit", formatUsd(settings.deposit.minCryptoUsd, { cents: false })],
                    ["Minimum bank deposit", formatUsd(settings.deposit.minBankUsd, { cents: false })],
                    ["Minimum withdrawal", formatUsd(settings.withdraw.minUsd, { cents: false })],
                    ["Crypto withdrawal fee", `${settings.withdraw.cryptoFeePct}% of amount`],
                    ["Bank withdrawal fee", formatUsd(settings.withdraw.bankFeeFlat)],
                    ["Rental service fee", `${settings.rental.serviceFeePct}% of rental cost`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-4 border-b border-line pb-2.5 text-[13.5px] last:border-0">
                      <dt className="text-muted">{k}</dt>
                      <dd className="font-mono font-semibold text-ink num">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-[12px] leading-relaxed text-muted">
                  Limits are read from live platform settings and can change. The checkout or withdrawal screen always
                  shows the amount that applies to your request.
                </p>
              </div>
            </Reveal>

            <Reveal delay={90}>
              <div className="on-dark relative h-full overflow-hidden rounded-2xl bg-[#091B2E] p-5 sm:p-6">
                <div
                  className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-champagne/10 blur-2xl"
                  aria-hidden="true"
                />
                <p className="eyebrow-mono relative text-champagne">Before you rent</p>
                <h3 className="h-sub relative mt-2.5 text-white">Read this first</h3>
                <ul className="relative mt-4 space-y-3 text-[13.5px] leading-relaxed text-[#C3CFDD]">
                  {[
                    "Read the Mining Risk Disclosure and Terms of Service.",
                    "Only commit funds you can afford to have tied up for the full term.",
                    "Understand that estimated output may be lower than the rental cost.",
                    "Check that withdrawals are available for your region and verification status.",
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
                      {t}
                    </li>
                  ))}
                </ul>
                <div className="relative mt-6 flex flex-wrap gap-2">
                  <Link
                    href="/legal/mining-risk-disclosure"
                    className="inline-flex min-h-10 items-center rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/[0.14]"
                  >
                    Mining Risk Disclosure
                  </Link>
                  <Link
                    href="/legal/terms"
                    className="inline-flex min-h-10 items-center rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/[0.14]"
                  >
                    Terms of Service
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Clock, title: "Manual review", body: "Deposits and withdrawals are reviewed by our team before funds move." },
              { icon: LifeBuoy, title: "Support tickets", body: "Open a ticket from your dashboard; support sees your account context." },
              { icon: ShieldCheck, title: "Scoped access", body: "Only your referring administrator and the root admin see your book." },
            ].map((x, i) => (
              <Reveal key={x.title} delay={i * 60}>
                <div className="flex h-full items-start gap-3 rounded-2xl border border-line bg-[#f8fafc] p-4">
                  <x.icon className="mt-0.5 h-5 w-5 shrink-0 text-royal" strokeWidth={1.8} aria-hidden="true" />
                  <div>
                    <p className="text-[13.5px] font-bold text-ink">{x.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{x.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <RiskNote className="mt-8" />
        </div>
      </section>

      <CtaBand
        eyebrow="Ready when you are"
        title="Ready to see"
        accent="available capacity?"
        body="Compare machines, check pricing per capacity unit and review illustrative estimates before creating an account."
        primary={{ href: "/machines", label: "View mining machines" }}
        secondary={{ href: "/faq", label: "Read the FAQ" }}
        photo="facility-data-hall"
      />
    </>
  );
}
