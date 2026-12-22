"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { loadScrollFx } from "@/lib/motion/scroll-fx";
import { prefersReducedMotion } from "@/lib/motion/scroll";
import { cn } from "@/lib/utils";

/** Phones get the static composition — motion budget stays on larger screens. */
function motionBudgetOk() {
  if (prefersReducedMotion()) return false;
  return !window.matchMedia("(max-width: 767px)").matches;
}

/**
 * Scroll-linked photo drift. Sits inside an `overflow-hidden` parent; the
 * child must be absolutely positioned (e.g. next/image `fill`), and the
 * -10% inset gives the ±speed% translation room without ever showing an edge.
 */
export function Parallax({
  children,
  speed = 7,
  className,
}: {
  children: ReactNode;
  /** Percent of own height travelled each way. Clamped to 8. */
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!motionBudgetOk()) return;
    const el = ref.current;
    const trigger = el?.parentElement;
    if (!el || !trigger) return;

    const span = Math.max(0, Math.min(8, speed));
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    loadScrollFx().then(({ gsap }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        gsap.fromTo(
          el,
          { yPercent: -span },
          {
            yPercent: span,
            ease: "none",
            scrollTrigger: { trigger, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      }, trigger);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [speed]);

  return (
    <div ref={ref} className={cn("absolute inset-[-10%]", className)}>
      {children}
    </div>
  );
}

/**
 * Scrubbed entrance: the element rises and settles as it crosses the viewport.
 * Pairs with (never replaces) the CSS `[data-reveal]` reveal.
 */
export function ScrubRise({
  children,
  className,
  distance = 26,
  start = "top 94%",
  end = "top 58%",
}: {
  children: ReactNode;
  className?: string;
  distance?: number;
  start?: string;
  end?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!motionBudgetOk()) return;
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    loadScrollFx().then(({ gsap }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        gsap.fromTo(
          el,
          { autoAlpha: 0.28, y: distance },
          {
            autoAlpha: 1,
            y: 0,
            ease: "none",
            scrollTrigger: { trigger: el, start, end, scrub: true },
          },
        );
      }, el);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [distance, start, end]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Gold hairline that draws itself across the width of the nearest `section`
 * as that section scrolls through the viewport.
 */
export function ScrollRule({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!motionBudgetOk()) return;
    const el = ref.current;
    const trigger = el?.closest("section") ?? el?.parentElement;
    if (!el || !trigger) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    loadScrollFx().then(({ gsap }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger, start: "top 72%", end: "bottom 78%", scrub: true },
          },
        );
      }, trigger);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "h-px w-full origin-left bg-[linear-gradient(90deg,#B58A4A_0%,#D9B66F_55%,rgba(217,182,111,0.05)_100%)]",
        className,
      )}
    />
  );
}
