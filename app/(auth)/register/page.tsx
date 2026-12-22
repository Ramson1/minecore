import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, KeyRound, ShieldCheck, UserPlus } from "lucide-react";

import { RegisterForm } from "@/components/auth/auth-forms";
import { Input, buttonClasses } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";
import { getAdminByReferralCode } from "@/lib/repo";

export const metadata: Metadata = {
  title: "Create account",
  description: "Register for MineCore with an administrator referral code.",
  alternates: { canonical: "/register" },
};

export const instant = false;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  await io();
  const user = await getSessionUser();
  if (user) redirect(user.role === "customer" ? "/dashboard" : "/admin");

  const sp = await searchParams;
  const code = typeof sp.ref === "string" ? sp.ref.trim().toUpperCase() : "";
  const admin = code ? getAdminByReferralCode(code) : undefined;

  if (!admin || !admin.referralCode) {
    return (
      <div>
        <div className="mb-6">
          <p className="eyebrow-mono text-goldink">Referral required</p>
          <h1 className="mt-3 font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
            Create your MineCore account
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            New customer accounts are opened through a MineCore administrator. Enter the referral code or open the
            sign-up link your administrator shared with you.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(9,27,46,0.04),0_18px_44px_-34px_rgba(16,42,70,0.35)] sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fbf4e6] text-goldink">
              <KeyRound className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-bold text-ink">Enter your administrator referral code</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                The code links your account to the administrator who referred you. Without one, registration
                cannot continue.
              </p>
            </div>
          </div>

          <form method="GET" action="/register" className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="ref" className="sr-only">
              Referral code
            </label>
            <Input
              id="ref"
              name="ref"
              type="text"
              required
              placeholder="e.g. MC-GOLD-4821"
              autoCapitalize="characters"
              autoComplete="off"
              className="!min-h-12 flex-1 font-mono text-[14px] uppercase tracking-[0.08em]"
              defaultValue={code}
            />
            <button type="submit" className={buttonClasses("gold", "lg", "shrink-0 sm:w-auto")}>
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {code && !admin && (
            <p className="mt-3 flex items-start gap-1.5 text-[12.5px] font-medium text-error-ink">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              The code &ldquo;{code}&rdquo; was not recognised or is no longer active. Check it with your
              administrator or open their sign-up link again.
            </p>
          )}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-[#f8fafc] px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
            <span className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
              <UserPlus className="h-3.5 w-3.5 text-goldink" aria-hidden="true" /> Your administrator shares
            </span>
            A sign-up link such as <span className="font-mono text-ink-2">minecore.io/r/MC-XXXX-0000</span>, or their
            referral code.
          </div>
          <div className="rounded-xl border border-line bg-[#f8fafc] px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
            <span className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
              <BadgeCheck className="h-3.5 w-3.5 text-goldink" aria-hidden="true" /> Already have a code?
            </span>
            Enter it above to continue to the registration form.
          </div>
        </div>

        <p className="mt-6 text-center text-[13px] text-muted">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-royal hover:text-navy">
            Sign in instead
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow-mono text-goldink">Create account</p>
        <h1 className="mt-3 font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
          Start your mining journey
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Fill in your details to open a MineCore customer account under your administrator.
        </p>
      </div>

      <RegisterForm referralCode={admin.referralCode} adminName={admin.fullName} />

      <p className="mt-6 text-center text-[13px] text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-royal hover:text-navy">
          Sign in
        </Link>
      </p>
    </div>
  );
}
