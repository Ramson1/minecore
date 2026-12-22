import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft } from "lucide-react";

import { LoginForm, type DemoAccountCard } from "@/components/auth/auth-forms";
import { Alert } from "@/components/ui";
import { getSessionUser, isDemoMode } from "@/lib/auth";
import { DEMO_ACCOUNTS, roleLabel } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your MineCore customer dashboard or administrator console.",
  alternates: { canonical: "/login" },
};

const SHORT_ROLE: Record<string, string> = {
  super_admin: "Super Admin",
  operations_admin: "Admin",
  finance_admin: "Finance",
  customer: "Customer",
};

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  await io();
  const user = await getSessionUser();
  if (user) redirect(user.role === "customer" ? "/dashboard" : "/admin");

  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : undefined;
  const errorCode = typeof sp.error === "string" ? sp.error : undefined;
  const demo = isDemoMode();

  const demoAccounts: DemoAccountCard[] = demo
    ? DEMO_ACCOUNTS.map((a) => ({
        email: a.email,
        label: a.label,
        description: a.description,
        role: SHORT_ROLE[a.role] ?? roleLabel(a.role),
      }))
    : [];

  return (
    <div>
      <div className="mb-7">
        <p className="eyebrow-mono text-goldink">Welcome back</p>
        <h1 className="mt-3 font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
          Sign in to MineCore
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Access your mining contracts, wallet, performance and support tickets.
        </p>
      </div>

      {errorCode === "demo-unavailable" && (
        <Alert tone="warning" icon={AlertTriangle} className="mb-4">
          That demo account is currently unavailable. Pick another demo account or sign in with your credentials.
        </Alert>
      )}

      <LoginForm next={next} demo={demo} demoAccounts={demoAccounts} />

      <div className="mt-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-line bg-[#f8fafc] px-4 py-3">
        <span className="inline-flex items-center rounded-full border border-[#d9c08d] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-goldink">
          Staff access · restricted
        </span>
        <span className="text-[12px] leading-relaxed text-muted">
          MineCore staff sign in here and are routed to the admin console.
        </span>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <Link
          href="/"
          className="inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to minecore.io
        </Link>
      </div>
    </div>
  );
}
