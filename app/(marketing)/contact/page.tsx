import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Mail, MessageSquareText, ShieldAlert } from "lucide-react";

import { ActionForm } from "@/components/controls";
import { Input, Field, Select, Textarea } from "@/components/ui";
import { PageHero } from "@/components/visual/page-hero";
import { Reveal } from "@/components/visual/reveal";
import { submitContactAction } from "@/lib/actions/customer";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the MineCore team with general questions about managed mining capacity, deposits, withdrawals or onboarding. Existing customers can open a support ticket from the dashboard.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        photo="facility-patch-panel"
        eyebrow="Contact"
        title="Talk to the"
        accent="MineCore team."
        description="Questions about machines, fees or onboarding? Send a message below. If you already have an account, a support ticket is usually the fastest route because it carries your account context."
      />

      <section className="bg-canvas">
        <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-10 lg:px-10 lg:py-16">
          <Reveal>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(9,27,46,0.04),0_24px_54px_-38px_rgba(16,42,70,0.35)] sm:p-7">
              <p className="eyebrow-mono text-goldink">Message us</p>
              <h2 className="h-sub mt-2.5 text-ink">Send us a message</h2>
              <p className="mt-1.5 text-[13.5px] text-muted">
                Fields marked <span className="font-semibold text-error-ink">*</span> are required. We reply to the email
                address you provide.
              </p>

              <div className="mt-5">
                <ActionForm
                  action={submitContactAction}
                  submitLabel="Send message"
                  pendingLabel="Sending…"
                  className="space-y-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" htmlFor="name" required>
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Amara Johnson"
                        required
                        minLength={2}
                      />
                    </Field>
                    <Field label="Email address" htmlFor="email" required>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        required
                      />
                    </Field>
                  </div>

                  <Field
                    label="What is this about?"
                    htmlFor="topic"
                    hint="This helps us route your message to the right team."
                  >
                    <Select id="topic" name="topic" defaultValue="general">
                      <option value="general">General question</option>
                      <option value="capacity">Machines and capacity</option>
                      <option value="payments">Deposits and withdrawals</option>
                      <option value="onboarding">Referral onboarding</option>
                      <option value="other">Something else</option>
                    </Select>
                  </Field>

                  <Field
                    label="Message"
                    htmlFor="message"
                    required
                    hint="Do not include passwords, private keys, seed phrases or full bank details."
                  >
                    <Textarea
                      id="message"
                      name="message"
                      rows={6}
                      required
                      minLength={10}
                      placeholder="Tell us how we can help…"
                    />
                  </Field>

                  <p className="rounded-xl border border-line bg-[#f8fafc] px-3.5 py-3 text-[12px] leading-relaxed text-muted">
                    This form sends a message to the MineCore team. It does not create or change an account, wallet or
                    contract. Never send passwords, one-time codes or wallet recovery phrases.
                  </p>
                </ActionForm>
              </div>
            </div>
          </Reveal>

          <aside className="space-y-5">
            <Reveal delay={80}>
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <p className="eyebrow-mono text-goldink">Direct lines</p>
                <h2 className="h-sub mt-2.5 text-ink">Other ways to reach us</h2>
                <ul className="mt-5 space-y-5 text-[13.5px]">
                  <li className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">Email</p>
                      <a
                        href={`mailto:${BRAND.supportEmail}`}
                        className="text-royal underline underline-offset-2 hover:text-navy"
                      >
                        {BRAND.supportEmail}
                      </a>
                      <p className="mt-0.5 text-[12px] text-muted">
                        Use for general enquiries and account-specific matters.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                      <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">Support tickets</p>
                      <p className="text-[13px] text-muted">
                        Signed-in customers can open and track tickets in the Support section of the dashboard.
                      </p>
                      <Link
                        href="/dashboard/support"
                        className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-royal hover:text-navy"
                      >
                        Go to support <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">Response times</p>
                      <p className="text-[13px] text-muted">
                        We aim to respond to messages within one business day. Urgent account security issues should be
                        flagged clearly in your message or ticket.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </Reveal>

            <Reveal delay={140}>
              <div className="rounded-2xl border border-[#ecdcbd] bg-[#fbf7ef] p-5">
                <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-goldink">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Before you write
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#5c4720]">
                  We will never ask for your password, one-time verification codes or wallet recovery phrases. For
                  questions about projected output, read the{" "}
                  <Link
                    href="/legal/mining-risk-disclosure"
                    className="font-semibold underline underline-offset-2"
                  >
                    Mining Risk Disclosure
                  </Link>{" "}
                  first, then ask us anything that is still unclear.
                </p>
              </div>
            </Reveal>
          </aside>
        </div>
      </section>
    </>
  );
}
