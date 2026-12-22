import { Suspense } from "react";
import { io } from "next/cache";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { SiteHeader, type HeaderAccount } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { getSessionUser } from "@/lib/auth";
import { roleLabel } from "@/lib/constants";

async function HeaderGate() {
  await io();
  const user = await getSessionUser();
  let account: HeaderAccount | null = null;
  if (user) {
    account = {
      name: user.fullName,
      roleLabel: user.role === "customer" ? "Customer" : roleLabel(user.role),
      href: user.role === "customer" ? "/dashboard" : "/admin",
      tone: user.avatarTone,
    };
  }
  return <SiteHeader account={account} />;
}

function PageFallback() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-10 pt-[120px] sm:px-6 sm:pt-[136px] lg:px-10" aria-busy="true" aria-label="Loading page">
      <div className="skeleton h-7 w-40" />
      <div className="skeleton mt-4 h-12 w-full max-w-xl" />
      <div className="skeleton mt-3 h-4 w-full max-w-2xl" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="skeleton h-44" />
        <div className="skeleton h-44" />
        <div className="skeleton h-44" />
      </div>
    </div>
  );
}

export const instant = false;

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-screen flex-col bg-canvas">
      <SmoothScroll />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy"
      >
        Skip to content
      </a>
      <Suspense fallback={<SiteHeader account={null} />}>
        <HeaderGate />
      </Suspense>
      <main id="main" className="flex-1">
        <Suspense fallback={<PageFallback />}>{children}</Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
