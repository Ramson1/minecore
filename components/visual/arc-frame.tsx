"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Wrapper for the featured-card conic arc. Owns its own visibility observer
 * so the animation only runs while the card is on screen (and the attribute
 * is set after hydration — never on the server markup).
 */
export function ArcFrame({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) el.dataset.arcRun = e.isIntersecting ? "1" : "0";
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
