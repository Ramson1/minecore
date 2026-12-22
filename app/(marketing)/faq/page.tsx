import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, LifeBuoy, ShieldAlert, Wallet } from "lucide-react";

import { ButtonLink, SectionHeading } from "@/components/ui";
import { CtaBand } from "@/components/visual/cta-band";
import { PageHero } from "@/components/visual/page-hero";
import { Reveal } from "@/components/visual/reveal";
import { FAQ_ITEMS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about MineCore mining power rental, contracts, estimated output, deposits, withdrawals, referral onboarding, account visibility and support.",
  alternates: { canonical: "/faq" },
};

const EXTRA_FAQS = [
  {
    q: "What happens to my reserved balance when a contract ends?",
    a: "Rental funds are reserved from your available cash balance at activation and released as the contract progresses. If an administrator cancels an active contract, any unearned reserved amount is returned to your available balance and recorded in your transaction ledger.",
  },
  {
    q: "Why do I have different balances?",
    a: "Your wallet separates available funds from reserved funds. Available funds can be used for new contracts or withdrawals (subject to review). Reserved funds are committed to active contracts and cannot be withdrawn while they remain reserved.",
  },
  {
    q: "Who do I contact if something looks wrong?",
    a: "Open a support ticket from your dashboard. Support can see your account context and escalate to the right team. For urgent account security concerns, say so in the ticket so it is prioritised.",
  },
];

const TOPICS = [
  {
    icon: Wallet,
    title: "Payments & withdrawals",
    text: "Deposits are reviewed and confirmed before credit; withdrawals are reviewed before payout.",
    href: "/how-it-works",
  },
  {
    icon: ShieldAlert,
    title: "Risk disclosure",
    text: "Mining output is variable and can be zero. Read the full risk disclosure before renting.",
    href: "/legal/mining-risk-disclosure",
  },
  {
    icon: LifeBuoy,
    title: "Still stuck?",
    text: "Send the team a message or open a ticket from your dashboard once signed in.",
    href: "/contact",
  },
];

export default function FaqPage() {
  const all = [...FAQ_ITEMS, ...EXTRA_FAQS];

  return (
    <>
      <PageHero
        photo="facility-rack-blue-grid"
        eyebrow="Help centre"
        title="Frequently asked"
        accent="questions."
        description="Straight answers about how capacity rental, payments, referral onboarding and account visibility work."
        parallax={false}
      />

      <section className="bg-canvas">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_320px] lg:items-start lg:gap-12 lg:px-10 lg:py-16">
          <div>
            <div className="space-y-3">
              {all.map((item, i) => (
                <details
                  key={item.q}
                  className="group overflow-hidden rounded-2xl border border-line border-l-[3px] border-l-transparent bg-white transition-colors open:border-l-[#B58A4A] open:shadow-[0_18px_44px_-30px_rgba(16,42,70,0.35)]"
                  open={i === 0}
                >
                  <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-display text-[15.5px] font-bold tracking-[-0.01em] text-ink marker:hidden sm:px-6 sm:text-[16.5px] [&::-webkit-details-marker]:hidden">
                    <span>
                      <span className="mr-2 font-mono text-[12px] font-semibold tracking-[0.06em] text-goldink num">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {item.q}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef3f8] text-royal transition-transform duration-200 group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                    </span>
                  </summary>
                  <div className="border-t border-line px-5 pb-5 pt-4 text-[14px] leading-[1.65] text-ink-2 sm:px-6">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>

            <Reveal className="mt-10">
              <SectionHeading eyebrow="Read next" title="Important documents" className="mb-4" />
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { href: "/legal/mining-risk-disclosure", label: "Mining Risk Disclosure" },
                  { href: "/legal/terms", label: "Terms of Service" },
                  { href: "/legal/privacy", label: "Privacy Policy" },
                ].map((d) => (
                  <Link
                    key={d.href}
                    href={d.href}
                    className="group flex min-h-12 items-center justify-between gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-[13.5px] font-semibold text-ink transition hover:border-royal/40 hover:text-royal"
                  >
                    {d.label}
                    <ArrowRight
                      className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-royal"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </Reveal>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            {TOPICS.map((t, i) => (
              <Reveal key={t.title} delay={i * 60}>
                <div className="rounded-2xl border border-line bg-white p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                    <t.icon className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <h2 className="mt-3 font-display text-[15.5px] font-bold tracking-[-0.015em] text-ink">{t.title}</h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t.text}</p>
                  <Link
                    href={t.href}
                    className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-royal hover:text-navy"
                  >
                    Learn more <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            ))}
            <Reveal delay={180}>
              <div className="on-dark relative overflow-hidden rounded-2xl bg-[#091B2E] p-5">
                <div
                  className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-champagne/10 blur-2xl"
                  aria-hidden="true"
                />
                <h2 className="relative font-display text-[16px] font-bold text-white">
                  Ready to explore capacity?
                </h2>
                <p className="relative mt-1.5 text-[13px] leading-relaxed text-[#C3CFDD]">
                  Registration requires a referral code from a MineCore administrator.
                </p>
                <ButtonLink href="/machines" variant="gold" size="sm" className="relative mt-4">
                  Browse machines <ArrowRight className="h-3.5 w-3.5" />
                </ButtonLink>
              </div>
            </Reveal>
          </aside>
        </div>
      </section>

      <CtaBand
        eyebrow="Still have questions?"
        title="Talk to"
        accent="the team."
        body="Send a message about machines, fees or onboarding. Signed-in customers can open a support ticket from the dashboard."
        primary={{ href: "/contact", label: "Contact support" }}
        secondary={{ href: "/machines", label: "Browse machines" }}
        photo="facility-fiber-patch"
        parallax={false}
      />
    </>
  );
}
