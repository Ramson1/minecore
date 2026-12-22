import Link from "next/link";
import { Mail, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/logo";
import { BRAND } from "@/lib/constants";

const COLUMNS = [
  {
    title: "Platform",
    links: [
      { href: "/machines", label: "Mining machines" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/register", label: "Open an account" },
      { href: "/login", label: "Customer sign in" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About MineCore" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact support" },
    ],
  },
  {
    title: "Legal & risk",
    links: [
      { href: "/legal/terms", label: "Terms of Service" },
      { href: "/legal/privacy", label: "Privacy Policy" },
      { href: "/legal/mining-risk-disclosure", label: "Mining Risk Disclosure" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="on-dark relative overflow-hidden bg-[#091B2E] text-[#C3CFDD]">
      <div className="relative mx-auto max-w-[1280px] px-4 pb-10 pt-14 sm:px-6 sm:pt-16 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.1fr] lg:gap-8">
          <div>
            <Logo onDark />
            <p className="mt-4 max-w-xs text-[13.5px] leading-[1.65] text-[#C3CFDD]/80">
              MineCore owns and operates professional mining hardware and rents hashrate capacity through fixed-term
              contracts. Outputs vary with network conditions and are never guaranteed.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7C8DA3]">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[14px] text-[#C3CFDD] transition-colors duration-150 hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7C8DA3]">Contact</h3>
            <a
              href={`mailto:${BRAND.supportEmail}`}
              className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-champagne transition-colors hover:text-white"
            >
              <Mail className="h-4 w-4" />
              {BRAND.supportEmail}
            </a>
            <p className="mt-3 text-[13px] leading-relaxed text-[#C3CFDD]/70">
              Existing customers can raise a ticket from the Support section of their dashboard.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.08] pt-6 text-[12.5px] text-[#7C8DA3] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {BRAND.legalName}. All rights reserved.</p>
          <p className="flex items-start gap-2 sm:items-center">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-champagne/80 sm:mt-0" aria-hidden="true" />
            Mining outcomes vary; nothing on this site is a guarantee of return.
          </p>
        </div>
      </div>

      {/* Oversized cropped wordmark watermark */}
      <div
        className="pointer-events-none relative -mb-[0.23em] select-none overflow-hidden text-center font-display text-[clamp(5rem,21vw,13.75rem)] font-extrabold leading-[0.8] tracking-[-0.05em] text-white/[0.04]"
        aria-hidden="true"
      >
        MINECORE
      </div>
    </footer>
  );
}
