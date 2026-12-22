"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/**
 * Catalogue-driven spec rail (P14). Renders nothing when `items` is empty —
 * strings must come from real machine rows. Loops at 42s, pauses on hover,
 * focus and when off-screen.
 */
export function SpecTicker({ items, className }: { items: string[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) el.dataset.tickerRun = e.isIntersecting ? "1" : "0";
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!items.length) return null;
  return (
    <div
      ref={ref}
      className={cn("ticker on-dark", className)}
      data-ticker=""
      role="region"
      aria-label="Fleet specifications"
    >
      <div className="ticker-track">
        {[0, 1].map((dup) => (
          <ul
            key={dup}
            className="flex shrink-0 items-center"
            aria-hidden={dup === 1 ? "true" : undefined}
            data-ticker-dup={dup === 1 ? "" : undefined}
          >
            {items.map((item, i) => (
              <li
                key={`${item}-${i}`}
                className="flex items-center gap-3 whitespace-nowrap pl-4 font-mono text-[11.5px] font-medium uppercase tracking-[0.12em] text-[#C3CFDD]"
              >
                {item}
                <span className="inline-block h-1.5 w-1.5 rotate-45 bg-champagne/80" aria-hidden="true" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
