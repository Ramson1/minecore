import type { Metadata } from "next";
import { ArrowRight, Building2, CircuitBoard, HandCoins, HeartHandshake, Server, ShieldCheck, Users } from "lucide-react";

import { ButtonLink, RiskNote, SectionHeading } from "@/components/ui";
import { CtaBand } from "@/components/visual/cta-band";
import { PageHero } from "@/components/visual/page-hero";
import { Reveal } from "@/components/visual/reveal";

export const metadata: Metadata = {
  title: "About MineCore",
  description:
    "MineCore owns and operates managed mining hardware and rents capacity through fixed-term contracts. Learn how the platform, referral onboarding and scoped oversight model work.",
  alternates: { canonical: "/about" },
};

const PILLARS = [
  {
    icon: Server,
    title: "We own the hardware",
    body: "Machines listed on MineCore are operated by the platform - hosting, power, cooling and maintenance sit with us. Customers rent capacity rather than buying equipment.",
  },
  {
    icon: CircuitBoard,
    title: "One fleet, many renters",
    body: "Each machine's capacity can be split across several fixed-term contracts. The marketplace shows how much of each machine is currently available before you commit.",
  },
  {
    icon: HandCoins,
    title: "Clear money flows",
    body: "Rental cost is reserved from your available cash balance when a contract starts. Deposits and withdrawals are reviewed before funds move, and every movement has a reference.",
  },
  {
    icon: Users,
    title: "Referral onboarding",
    body: "Every customer joins through an administrator's referral link. That administrator oversees your account, and the root administrator maintains platform-wide access for operations and compliance.",
  },
  {
    icon: ShieldCheck,
    title: "Scoped access by design",
    body: "Administrators only see customers in their own referral book. Staff actions are written to an append-only audit trail, so every change can be traced.",
  },
  {
    icon: HeartHandshake,
    title: "Honest about risk",
    body: "Mining output depends on network difficulty, coin prices and uptime. We label projections as estimates and never promise a return.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        photo="facility-network-rack"
        eyebrow="About MineCore"
        title="Managed mining power,"
        accent="built on clear terms."
        description="MineCore is a cryptocurrency mining power rental platform. We operate the machines and offer their capacity through fixed-term contracts, with itemised costs, illustrative estimates and a dashboard that shows exactly where your contracts stand."
      />

      <section className="bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-12">
            <Reveal>
              <SectionHeading
                eyebrow="Operating model"
                title="What MineCore does - and what it does not"
                description="We keep the model deliberately simple so customers can evaluate the cost and the risk separately."
              />
              <div className="prose-mc mt-6 max-w-none">
                <p>
                  Mining hardware is expensive to buy, noisy to host and demanding to maintain. MineCore exists to
                  separate those operational responsibilities from the decision to rent mining capacity. The
                  platform procures and runs the fleet; customers choose a machine, a capacity amount and a term.
                </p>
                <p>
                  When a contract is confirmed, the rental cost and service fee are reserved from the customer&apos;s
                  available cash balance and the machine&apos;s available capacity is reduced for the duration of the
                  term. Mining estimates accrue to the contract and are shown in the dashboard, clearly labelled as
                  estimated output.
                </p>
                <p>
                  MineCore does not guarantee mining returns, does not operate an investment scheme and does not
                  offer financial advice. Coin prices and network difficulty move constantly, and actual output
                  can be lower than any projection shown on the platform.
                </p>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {PILLARS.map((p, i) => (
                  <Reveal key={p.title} delay={(i % 2) * 70}>
                    <article className="card-lift h-full rounded-2xl border border-line bg-white p-5 hover:border-[#cfdae6]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                        <p.icon className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[16.5px] font-bold tracking-[-0.015em] text-ink">
                        {p.title}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-[1.65] text-ink-2">{p.body}</p>
                    </article>
                  </Reveal>
                ))}
              </div>
            </Reveal>

            <aside className="space-y-5 lg:sticky lg:top-24">
              <Reveal>
                <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                  <p className="eyebrow-mono text-goldink">Visibility</p>
                  <h2 className="h-sub mt-2.5 text-ink">Who can see your account</h2>
                  <ul className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-ink-2">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#B58A4A]" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-ink">You</strong> - full access to your dashboard, wallet,
                        contracts and support tickets.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#174b78]" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-ink">Your referring administrator</strong> - the staff member
                        whose referral code you registered with. They only see customers in their own book.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-success" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-ink">The root administrator</strong> - platform-wide
                        oversight for operations, finance, security and compliance.
                      </span>
                    </li>
                  </ul>
                  <p className="mt-4 border-t border-line pt-4 text-[12.5px] leading-relaxed text-muted">
                    Other administrators cannot see your account. Staff actions on your account are recorded in the
                    platform audit trail.
                  </p>
                </div>
              </Reveal>

              <Reveal delay={80}>
                <div className="on-dark relative overflow-hidden rounded-2xl bg-[#091B2E] p-5 sm:p-6">
                  <div
                    className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-champagne/10 blur-2xl"
                    aria-hidden="true"
                  />
                  <Building2 className="relative h-6 w-6 text-champagne" aria-hidden="true" />
                  <h2 className="relative mt-3 font-display text-[18px] font-bold text-white">
                    Have a question before joining?
                  </h2>
                  <p className="relative mt-2 text-[13.5px] leading-relaxed text-[#C3CFDD]">
                    Read the FAQ or contact the team. Account-specific support is available from your dashboard once
                    you are signed in.
                  </p>
                  <div className="relative mt-4 flex flex-wrap gap-2">
                    <ButtonLink href="/faq" variant="dark" size="sm">
                      Read the FAQ
                    </ButtonLink>
                    <ButtonLink href="/contact" variant="gold" size="sm">
                      Contact us <ArrowRight className="h-3.5 w-3.5" />
                    </ButtonLink>
                  </div>
                </div>
              </Reveal>
            </aside>
          </div>

          <RiskNote className="mt-10" />
        </div>
      </section>

      <CtaBand
        eyebrow="Live availability"
        title="See what is available"
        accent="right now."
        body="Live availability across the managed fleet."
        primary={{ href: "/machines", label: "Browse machines" }}
        secondary={{ href: "/faq", label: "Read the FAQ" }}
        photo="facility-network-rack"
      />
    </>
  );
}
