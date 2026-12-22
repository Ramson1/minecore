import Link from "next/link";
import { io } from "next/cache";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Landmark,
  ScrollText,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { AreaChart } from "@/components/charts";
import { MachineCard } from "@/components/machine-card";
import { Hero } from "@/components/marketing/hero";
import { ArrowLink, ButtonLink, RiskNote, SectionHeading } from "@/components/ui";
import { CtaBand } from "@/components/visual/cta-band";
import { Photo, PhotoCaption } from "@/components/visual/photo";
import { ProcessSteps } from "@/components/visual/process-steps";
import { Reveal } from "@/components/visual/reveal";
import { Parallax, ScrubRise, ScrollRule } from "@/components/scroll/scroll-fx";
import { FAQ_ITEMS, COINS } from "@/lib/constants";
import { getDb } from "@/lib/demo/store";
import { featuredMachines, getMachine, getSettings, listMachines, miningSeries } from "@/lib/repo";
import { quoteRental } from "@/lib/rental";
import { formatCrypto, formatNumber, formatUsd } from "@/lib/utils";

const PROCESS_STEPS = [
  {
    n: "01",
    title: "Choose a machine and capacity",
    body: "Compare hashrate, power, efficiency and available capacity across our managed fleet, then pick the share you want to rent and how long you want it for.",
    points: ["Hashrate, power and efficiency on every listing", "Live availability shown per machine"],
  },
  {
    n: "02",
    title: "Fund and activate your contract",
    body: "Deposit crypto or bank funds, then confirm capacity and duration. The rental cost is reserved and your fixed-term contract starts.",
    points: ["Rental cost and service fee shown before you confirm", "Funds reserved per contract"],
  },
  {
    n: "03",
    title: "Your capacity is put to work",
    body: "MineCore operates and maintains the hardware. Hosting, power, cooling and repairs sit with us, and estimated output is tracked per contract from day one.",
    points: ["No hardware to buy, host or maintain", "Estimated output tracked daily per contract"],
  },
  {
    n: "04",
    title: "Track performance and withdraw",
    body: "Follow estimated output, accumulated rewards and contract progress in your dashboard. Request withdrawals once identity checks are complete.",
    points: ["Withdrawals reviewed before payout", "Full transaction ledger in your wallet"],
  },
];

export default async function HomePage() {
  await io();
  const featured = featuredMachines();
  const settings = getSettings();
  const heroMachine = getMachine("atlas-s21-pro") ?? featured[0];
  const machines = listMachines();
  const exampleQuote = quoteRental(
    heroMachine,
    Math.min(50, Math.max(heroMachine.availableCapacity, 10)),
    30,
    settings,
    COINS[heroMachine.coin].symbol === "BTC" ? settings.coinPrices.BTC : settings.coinPrices[heroMachine.coin],
  );

  // Illustrative platform trend built from seeded demo mining records.
  const demoMining = getDb().mining;
  const series = miningSeries(demoMining, 30);
  const chartData = series.labels.map((label, i) => ({
    label: label.slice(5).replace("-", "/"),
    value: series.values[i],
  }));

  const algorithms = Array.from(new Set(machines.map((m) => m.algorithm)));
  const minDays = Math.min(heroMachine.minDays, settings.rental.minDurationDays);
  const maxDays = Math.min(heroMachine.maxDays, settings.rental.maxDurationDays);

  // Ticker strings come only from real catalogue rows; empty list renders nothing.
  const tickerItems = machines.map((m) => {
    const power = m.powerW >= 1000 ? `${(m.powerW / 1000).toFixed(2)} kW` : `${m.powerW} W`;
    return `${m.name} · ${formatNumber(m.hashrateValue, 2)} ${m.hashrateUnit} · ${power} · ${m.cooling}`;
  });

  const stats =
    machines.length > 0 && algorithms.length > 0
      ? [
          { value: String(machines.length), unit: "", label: "Machines listed", note: "Live catalogue" },
          { value: String(algorithms.length), unit: "", label: "Mining algorithms", note: "Across active machines" },
          { value: String(settings.rental.serviceFeePct), unit: "%", label: "Platform service fee", note: "Shown before you confirm" },
          {
            value: `${settings.rental.minDurationDays}–${settings.rental.maxDurationDays}`,
            unit: "days",
            label: "Contract terms",
            note: "Fixed-term capacity rental",
          },
        ]
      : [
          { value: "Fixed-term", unit: "", label: "Hashing power rental", note: "No hardware to buy, host or maintain" },
          { value: "Reviewed", unit: "", label: "Withdrawal payouts", note: "Requests checked before release" },
        ];

  const heroChips = [
    {
      label: "Featured machine",
      value: heroMachine.name,
      sub: `${formatNumber(heroMachine.hashrateValue, 0)} ${heroMachine.hashrateUnit} · ${(heroMachine.powerW / 1000).toFixed(2)} kW`,
    },
    {
      label: "Rental from",
      value: `${formatUsd(heroMachine.pricePerUnitDay)}`,
      sub: `per ${heroMachine.capacityUnit} per day`,
    },
    {
      label: "Contract terms",
      value: `${minDays}–${maxDays} days`,
      sub: `${settings.rental.serviceFeePct}% service fee · fixed-term`,
    },
  ];

  return (
    <>
      {/* ---------------------------------------------------------------- */}
      {/* Hero — WebGL data-hall scroll stage (static photo fallback)       */}
      {/* ---------------------------------------------------------------- */}
      <Hero chips={heroChips} tickerItems={tickerItems} />

      {/* ---------------------------------------------------------------- */}
      {/* Metrics strip — DB-backed facts only (P9)                         */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10">
          <dl className={`grid gap-px bg-line ${stats.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2"}`}>
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 70} className="bg-white px-1 py-8 sm:px-6 sm:py-10 lg:px-8">
                <dd className="font-display text-[clamp(2.5rem,1.6rem+3vw,3.75rem)] font-bold leading-none tracking-[-0.03em] text-ink num">
                  {s.value}
                  {s.unit && <span className="ml-1.5 text-[0.4em] font-semibold tracking-[-0.01em] text-muted">{s.unit}</span>}
                </dd>
                <dt className="mt-3 text-[13.5px] font-medium text-ink">{s.label}</dt>
                <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">{s.note}</p>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Featured machines — arc on the first card only (P6)              */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="The fleet"
              title="Featured mining machines."
              description="Each machine line is offered in capacity units with live availability. Prices are per unit per day, before the platform service fee."
            />
            <ArrowLink href="/machines" className="shrink-0 pb-1">
              View all machines
            </ArrowLink>
          </Reveal>

          {featured.length > 0 ? (
            <div className="mt-10 grid gap-5 lg:grid-cols-12">
              <Reveal className="lg:col-span-8">
                <MachineCard machine={featured[0]} featured />
              </Reveal>
              {featured.length > 1 && (
                <div className="grid gap-5 lg:col-span-4">
                  {featured.slice(1, 3).map((m, i) => (
                    <Reveal key={m.id} delay={90 + i * 70}>
                      <MachineCard machine={m} />
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Reveal className="mt-10 rounded-3xl border border-line bg-white p-8 text-center sm:p-12">
              <h3 className="h-sub text-ink">Catalogue is being updated</h3>
              <p className="mx-auto mt-2 max-w-md text-[14.5px] leading-relaxed text-muted">
                Fleet availability changes regularly. Contact our team for current capacity and contract terms.
              </p>
              <div className="mt-5">
                <ButtonLink href="/contact" variant="gold" size="md">
                  Contact support
                </ButtonLink>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works — pinned 4-step chapter (P8)                         */}
      {/* ---------------------------------------------------------------- */}
      <ProcessSteps
        eyebrow="How it works"
        title={
          <>
            Four steps from capacity <span className="font-serif font-normal italic tracking-[-0.01em] text-champagne">to contract.</span>
          </>
        }
        description="MineCore removes the operational burden of mining. You choose capacity, we run the machines, and every figure is tracked in your dashboard."
        steps={PROCESS_STEPS}
        footnote={
          <>
            Estimated output is illustrative and not guaranteed. Read the{" "}
            <Link href="/legal/mining-risk-disclosure" className="text-champagne underline underline-offset-2 hover:text-white">
              Mining Risk Disclosure
            </Link>{" "}
            before renting.
          </>
        }
      />

      {/* ---------------------------------------------------------------- */}
      {/* Estimate vs risk — light reading surface (P9) + FAQ              */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <Reveal className="lg:col-span-5">
              <p className="eyebrow-mono text-goldink">Estimates, shown honestly</p>
              <ScrubRise className="mt-4">
                <h2 className="pull-quote text-ink">Estimates are not promises.</h2>
              </ScrubRise>
              <div className="mt-6 max-w-md">
                <ScrollRule />
              </div>
              <p className="mt-5 max-w-md text-[15.5px] leading-[1.65] text-ink-2">
                Every projection on MineCore is labelled. The contract price is fixed and known before you confirm.
                Estimated output depends on conditions outside anyone&apos;s control — so we show it as an estimate,
                next to the risk.
              </p>
              <ul className="mt-7 space-y-2.5">
                {[
                  "Network difficulty and hashrate growth",
                  "Energy, hosting and maintenance terms",
                  "Market price of the asset mined",
                  "Contract terms and duration",
                ].map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-[14.5px] text-ink-2">
                    <span className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rotate-45 bg-[#B58A4A]" aria-hidden="true" />
                    {r}
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <ButtonLink href="/legal/mining-risk-disclosure" variant="outline" size="md">
                  Read the Mining Risk Disclosure
                  <ArrowRight className="h-4 w-4" />
                </ButtonLink>
              </div>
            </Reveal>

            <Reveal delay={100} className="lg:col-span-7">
              <div className="rounded-2xl border border-line border-t-2 border-t-[#B58A4A] bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-goldink">
                      Worked example
                    </p>
                    <h3 className="mt-1.5 font-display text-[22px] font-bold tracking-[-0.02em] text-ink">
                      {heroMachine.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="tag-est">Illustrative</span>
                    <span className="tag-est">Estimated</span>
                  </div>
                </div>

                <dl className="mt-5 space-y-0 text-[14px]">
                  {[
                    { k: "Capacity rented", v: `${formatNumber(exampleQuote.capacity, 2)} ${heroMachine.capacityUnit}` },
                    { k: "Contract duration", v: `${exampleQuote.days} days` },
                    { k: "Price per unit per day", v: formatUsd(exampleQuote.pricePerUnitDay) },
                    { k: "Rental cost", v: formatUsd(exampleQuote.rentalCost) },
                    { k: `Service fee (${settings.rental.serviceFeePct}%)`, v: formatUsd(exampleQuote.serviceFee) },
                  ].map((row) => (
                    <div key={row.k} className="flex items-center justify-between gap-4 border-b border-line py-2.5">
                      <dt className="text-muted">{row.k}</dt>
                      <dd className="font-semibold text-ink num">{row.v}</dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-4 rounded-xl bg-[#f8fafc] px-4 py-3.5">
                    <dt className="font-semibold text-ink">Total contract cost</dt>
                    <dd className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink num">
                      {formatUsd(exampleQuote.total)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 rounded-xl border border-[#eadfc8] bg-[#fbf7ef] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-goldink">
                      Estimated gross output
                    </p>
                    <span className="tag-est">Estimated · not guaranteed</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                    <p className="font-display text-[26px] font-extrabold leading-none tracking-[-0.02em] text-ink num">
                      {formatCrypto(exampleQuote.estCoin, heroMachine.coin, 6)}
                    </p>
                    <p className="text-[13px] text-muted num">≈ {formatUsd(exampleQuote.estUsd)} at current coin price</p>
                  </div>
                  <p className="mt-2.5 text-[12px] leading-relaxed text-muted">
                    Estimated gross mining output before pool or network costs, based on the machine&apos;s configured
                    reference rate. Actual output will vary and may be materially different.
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] text-muted">Figures update with current settings and reference values.</p>
                  <ArrowLink href="/legal/mining-risk-disclosure">Read the risk disclosure</ArrowLink>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Compact risk + FAQ */}
          <div className="mt-20 grid gap-10 border-t border-line pt-14 lg:grid-cols-12 lg:gap-12">
            <Reveal className="lg:col-span-4">
              <SectionHeading
                eyebrow="Before you rent"
                title="Mining is variable. We plan around that."
                description="No platform can promise mining output. What we can promise is transparent pricing, clear reporting and a documented risk framework."
              />
              <div className="mt-6 space-y-2.5">
                {[
                  { t: "Price risk", d: "Coin prices move; USD value of output can fall sharply." },
                  { t: "Network risk", d: "Difficulty and hashrate growth reduce output per unit over time." },
                  { t: "Operational risk", d: "Downtime, maintenance and pool luck can lower actual output." },
                ].map((r) => (
                  <div key={r.t} className="rounded-xl border border-line bg-[#fafbfd] px-4 py-3">
                    <p className="text-[13.5px] font-semibold text-ink">{r.t}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{r.d}</p>
                  </div>
                ))}
              </div>
              <ArrowLink href="/faq" className="mt-5">
                Read all frequently asked questions
              </ArrowLink>
            </Reveal>

            <Reveal delay={100} className="lg:col-span-8">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-goldink">Common questions</p>
              <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {FAQ_ITEMS.slice(0, 5).map((item, i) => (
                  <details
                    key={item.q}
                    className="group border-l-2 border-transparent px-5 py-4 open:border-[#B58A4A] sm:px-6"
                    open={i === 0}
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <ChevronDown
                        className="h-[18px] w-[18px] shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mt-2.5 max-w-2xl text-[14.5px] leading-[1.65] text-ink-2">{item.a}</p>
                  </details>
                ))}
              </div>
              <RiskNote className="mt-5">
                MineCore does not guarantee returns, protect against coin price declines, or offer investment advice.
                Contract costs are fixed and payable up front; estimated output is illustrative only.
              </RiskNote>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Inside the platform — bento (P5)                                  */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-y border-line bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <Reveal>
            <SectionHeading
              eyebrow="Inside the platform"
              title={
                <>
                  Everything you need to run contracts{" "}
                  <span className="font-serif font-normal italic tracking-[-0.01em]">with clarity.</span>
                </>
              }
              description="The dashboard is built around three questions: what did I rent, what has it produced, and where is my money?"
            />
          </Reveal>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {/* Wide photographic cell */}
            <Reveal className="lg:col-span-7 lg:row-span-2">
              <article className="relative flex h-full min-h-[420px] flex-col justify-end overflow-hidden rounded-3xl bg-[#091B2E] p-7 sm:p-8 lg:min-h-[540px]">
                <div className="absolute inset-0" aria-hidden="true">
                  <Parallax speed={6}>
                    <Photo photo="facility-technician-console" sizes="(min-width: 1024px) 720px, 100vw" />
                  </Parallax>
                </div>
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,27,46,0.25)_0%,rgba(9,27,46,0.55)_45%,rgba(9,27,46,0.94)_100%)]" aria-hidden="true" />
                <div className="relative">
                  <p className="eyebrow-mono text-champagne">Platform visibility</p>
                  <h3 className="mt-3 max-w-md font-display text-[26px] font-bold leading-[1.12] tracking-[-0.02em] text-white sm:text-[30px]">
                    Performance you can actually inspect.
                  </h3>
                  <p className="mt-3 max-w-md text-[15px] leading-[1.6] text-[#C3CFDD]">
                    Every contract records daily estimated output in coin and USD value. The dashboard rolls this into
                    7-day, 30-day and all-time views per contract and per coin.
                  </p>
                  <div className="mt-5">
                    <ArrowLink href="/how-it-works" onDark>
                      See the full process
                    </ArrowLink>
                  </div>
                  <div className="mt-6">
                    <PhotoCaption onDark>Illustrative · data-centre environment</PhotoCaption>
                  </div>
                </div>
              </article>
            </Reveal>

            {/* Tall demo chart cell — the one cell with the gold hairline */}
            <Reveal delay={80} className="lg:col-span-5 lg:row-span-2">
              <article className="flex h-full flex-col rounded-3xl border border-[rgba(181,138,74,0.35)] bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-goldink">
                      Demo network preview
                    </p>
                    <h3 className="mt-1.5 font-display text-[19px] font-bold tracking-[-0.02em] text-ink">
                      Estimated daily mining output
                    </h3>
                    <p className="mt-1 text-[12.5px] text-muted">Last 30 days · seeded demo dataset · USD value</p>
                  </div>
                  <span className="tag-est">Illustrative</span>
                </div>
                <div className="mt-5 flex-1">
                  <AreaChart
                    data={chartData}
                    tone="gold"
                    height={200}
                    label="Demo estimated daily mining output over the last 30 days in USD"
                    format="usdCompact"
                  />
                </div>
                <div className="mt-4 flex items-end justify-between gap-3 rounded-xl bg-[#f8fafc] px-4 py-3">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                    30-day total
                  </p>
                  <p className="font-display text-[20px] font-extrabold tracking-[-0.02em] text-ink num">
                    {formatUsd(series.total)}
                  </p>
                </div>
                <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                  Illustrative demo data — not a representation of customer returns. Customers see their own
                  contract-level data.
                </p>
              </article>
            </Reveal>

            {[
              {
                icon: Wallet,
                title: "Multi-asset wallet with clear ledger",
                body: "Available and locked balances are separated for every asset, with a full transaction ledger behind each movement.",
              },
              {
                icon: ScrollText,
                title: "Fixed-term contracts, itemised costs",
                body: "Every contract shows capacity, price per unit per day, service fee, duration and estimated output before you confirm.",
              },
              {
                icon: Landmark,
                title: "Deposits and withdrawals with review",
                body: "Crypto and bank deposits are matched by reference. Withdrawal requests are reviewed before manual payout.",
              },
            ].map((c, i) => (
              <Reveal key={c.title} delay={i * 70} className="lg:col-span-4">
                <article className="h-full rounded-3xl border border-line bg-white p-6 sm:p-7">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                    <c.icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  </span>
                  <h3 className="mt-4 font-display text-[19px] font-bold tracking-[-0.015em] text-ink">{c.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">{c.body}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-[13px] text-muted">
              <Activity className="h-4 w-4 text-royal" aria-hidden="true" />
              Role-based staff oversight, notifications and support tickets sit alongside every account.
            </p>
            <ArrowLink href="/how-it-works">How MineCore works</ArrowLink>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* CTA slab (P13)                                                    */}
      {/* ---------------------------------------------------------------- */}
      <CtaBand
        eyebrow="Onboarding is referral-based"
        title="Your first contract starts"
        accent="with a referral code."
        body="Ask your MineCore administrator for their referral code or sign-up link, create your account, verify your email, then fund your wallet and choose a machine."
        primary={{ href: "/register", label: "Create an account" }}
        secondary={{ href: "/login", label: "Sign in" }}
        footnote={
          <span className="inline-flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
            Mining outcomes vary; nothing on this site is a guarantee of return.
          </span>
        }
      />
    </>
  );
}
