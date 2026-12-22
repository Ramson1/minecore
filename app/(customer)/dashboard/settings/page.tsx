import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, LifeBuoy, Palette, ShieldCheck, UserRound } from "lucide-react";

import { ThemeSelector } from "@/components/theme/theme-selector";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { requireCustomer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Settings",
  description: "Choose how your MineCore customer dashboard looks on this device.",
};

const QUICK_LINKS = [
  {
    href: "/dashboard/profile",
    title: "Profile & account",
    description: "Name, contact details, verification status and sign-in details.",
    icon: UserRound,
  },
  {
    href: "/dashboard/profile#security",
    title: "Security",
    description: "Password, two-factor sign-in and active sessions.",
    icon: ShieldCheck,
  },
  {
    href: "/dashboard/support",
    title: "Support",
    description: "Open a ticket or read replies from the MineCore team.",
    icon: LifeBuoy,
  },
];

export default async function SettingsPage() {
  await requireCustomer();

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Workspace settings"
        description="Set the look of your customer dashboard. The theme applies to every customer page on this device."
      />

      <div className="grid min-w-0 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Appearance"
            description="Pick Light, Dark or Auto. Auto follows your device setting and is the default."
            icon={Palette}
          />
          <div className="border-t border-line px-5 py-5 sm:px-6">
            <ThemeSelector />
          </div>
        </Card>

        <Card>
          <CardHeader title="More settings" description="Account, security and help pages." icon={ShieldCheck} />
          <ul className="divide-y divide-line border-t border-line">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-[var(--mc-card-2)] sm:px-6"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--mc-tile)] text-[var(--mc-icon)]">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 text-[13.5px] font-bold text-ink">
                        {item.title}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-relaxed text-muted-strong">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
