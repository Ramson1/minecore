import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { VerifyForm } from "@/components/auth/auth-forms";
import { getSessionUser, isDemoMode } from "@/lib/auth";
import { DEMO_OTP } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Enter the 6-digit verification code to activate your MineCore account.",
  alternates: { canonical: "/verify-email" },
};

export const instant = false;

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  await io();
  const sp = await searchParams;
  const user = await getSessionUser();
  const queryEmail = typeof sp.email === "string" ? sp.email.trim().toLowerCase() : "";

  if (user) {
    if (user.role !== "customer") redirect("/admin");
    if (user.status !== "pending") redirect("/dashboard");
  } else if (!queryEmail) {
    redirect("/login");
  }

  const email = user?.email ?? queryEmail;
  const name = user?.fullName ?? "";
  const demoOtp = isDemoMode() ? DEMO_OTP : undefined;

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow-mono text-goldink">One last step</p>
        <h1 className="mt-3 font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
          {name ? `Verify your email, ${name.split(" ")[0]}` : "Verify your email"}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Your account is created and waiting for email verification. Confirm the code to unlock the marketplace,
          wallet and contracts.
        </p>
      </div>

      <VerifyForm email={email} demoOtp={demoOtp} />
    </div>
  );
}
