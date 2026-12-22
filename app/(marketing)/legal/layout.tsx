import Link from "next/link";
import { FileText, Lock, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

const LEGAL_NAV = [
  { href: "/legal/terms", label: "Terms of Service", icon: FileText },
  { href: "/legal/privacy", label: "Privacy Policy", icon: Lock },
  { href: "/legal/mining-risk-disclosure", label: "Mining Risk Disclosure", icon: ShieldAlert },
];

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <section className="on-dark relative overflow-hidden border-b border-white/10 bg-liquid-dark">
        <div className="pointer-events-none absolute inset-0 bg-line-grid opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1280px] px-4 pb-10 pt-[120px] sm:px-6 sm:pb-12 sm:pt-[152px] lg:px-10">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-champagne">Legal &amp; risk</p>
          <h1 className="mt-2.5 font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] text-white sm:text-[40px]">
            Platform documents
          </h1>
          <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-white/70">
            The terms that govern use of MineCore, how personal data is handled, and the risks of mining power rental.
          </p>
        </div>
      </section>

      <section className="bg-liquid-light">
        <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="mb-7 flex items-start gap-3 rounded-2xl border border-[#f0d7a8] bg-[#fdf6e9] px-4 py-3.5 text-[13px] leading-relaxed text-[#7a5410]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <div>
              <p className="font-semibold">Current platform documents - version 1.0</p>
              <p className="mt-0.5 opacity-90">
                These documents govern use of MineCore. When you create an account you must accept the Terms and
                Conditions, the Privacy Policy and the Mining Risk Disclosure; the accepted version is stored with
                your account.
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:items-start lg:gap-12">
            <nav aria-label="Legal documents" className="grid gap-1.5 lg:sticky lg:top-24">
              {LEGAL_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-11 items-center gap-2.5 rounded-xl border border-transparent px-3.5 text-[13.5px] font-medium text-[#3a4a5d] transition hover:border-line hover:bg-white hover:text-ink"
                >
                  <item.icon className="h-4 w-4 text-gold" strokeWidth={1.9} />
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 rounded-xl border border-line bg-white p-3.5 text-[12px] leading-relaxed text-muted-strong">
                Questions about these documents? Contact{" "}
                <Link href="/contact" className="font-semibold text-royal underline underline-offset-2">
                  the team
                </Link>
                .
              </div>
            </nav>

            <article className="card-surface min-w-0 px-5 py-6 sm:px-8 sm:py-9">
              <div className="prose-mc max-w-none">{children}</div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
