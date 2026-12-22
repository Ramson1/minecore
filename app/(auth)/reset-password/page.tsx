import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { ResetForm } from "@/components/auth/auth-forms";
import { getSessionUser, isDemoMode } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Enter your email reset code and choose a new password for your MineCore account.",
  alternates: { canonical: "/reset-password" },
};

export const instant = false;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  await io();
  const demo = isDemoMode();
  const user = await getSessionUser();
  if (user) redirect(user.role === "customer" ? "/dashboard" : "/admin");

  const sp = await searchParams;
  const email = typeof sp.email === "string" ? sp.email.trim().toLowerCase() : "";

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow-mono text-goldink">Account recovery</p>
        <h1 className="mt-3 font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
          Set a new password
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Enter the 6-digit code we sent to your email, then choose a strong password with at least 8 characters,
          including a letter and a number.
        </p>
      </div>

      {demo && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#eadfc8] bg-[#fbf7ef] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#5c4720]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-goldink" aria-hidden="true" />
          <span>
            Demo mode: no email is sent. Request a reset from the Forgot password page, then use code{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-ink">123456</code>{" "}
            here. Resetting changes that demo account&apos;s password in this running demo until the server restarts.
          </span>
        </div>
      )}

      <ResetForm email={email} />

      <div className="mt-6 border-t border-line pt-5">
        <Link
          href="/login"
          className="inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
