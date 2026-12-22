"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the error to the browser console for debugging; never render raw stack traces.
    console.error("MineCore route error:", error);
  }, [error]);

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-midnight px-5 py-16 text-center text-white">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 25% 0%, rgba(23,75,120,0.55) 0%, transparent 70%), radial-gradient(45% 40% at 80% 100%, rgba(181,138,74,0.25) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-champagne/30 bg-white/[0.06] text-champagne">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <p className="mt-5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-champagne">Unexpected error</p>
      <h1 className="mt-2 font-display text-[26px] font-extrabold tracking-[-0.03em] sm:text-[34px]">
        Something went wrong on this page
      </h1>
      <p className="mt-3 max-w-md text-[14px] leading-relaxed text-white/65">
        The console or marketplace hit an unexpected error while rendering. Try again — if it keeps happening, our
        support team can help.
      </p>
      {error.digest && (
        <p className="mt-3 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 font-mono text-[11.5px] text-white/55">
          Reference: {error.digest}
        </p>
      )}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-b from-[#e4c583] to-[#b58a4a] px-5 text-[14px] font-bold text-[#102a46] shadow-[0_10px_24px_-12px_rgba(181,138,74,0.8)] transition-[filter] hover:brightness-[1.04]"
        >
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 text-[14px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/10"
        >
          <Home className="h-4 w-4" /> Back to home
        </Link>
      </div>
    </div>
  );
}
