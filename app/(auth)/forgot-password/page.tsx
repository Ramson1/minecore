import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LifeBuoy } from "lucide-react";

import { ForgotForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request password reset instructions for your MineCore account.",
  alternates: { canonical: "/forgot-password" },
};

export default function ForgotPasswordPage() {
  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow-mono text-goldink">Account recovery</p>
        <h1 className="mt-3 font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
          Forgot your password?
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Enter the email address linked to your MineCore account and we will send instructions to reset your
          password.
        </p>
      </div>

      <ForgotForm />

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-line bg-[#f8fafc] px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
        <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-goldink" aria-hidden="true" />
        <span>
          Still locked out? Contact your administrator or email{" "}
          <a href="mailto:support@minecore.io" className="font-semibold text-royal hover:text-navy">
            support@minecore.io
          </a>{" "}
          from your registered email address.
        </span>
      </div>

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
