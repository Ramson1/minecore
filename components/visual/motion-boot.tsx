"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * CSS-first motion boot:
 * - adds `motion-ok` (only when the user has not asked for reduced motion)
 * - flips `hero-in` so the hero line-mask / zoom run on first paint
 * - reveals [data-reveal] elements once on scroll
 * Loops (ticker, conic arc) own their own visibility observers inside their
 * client components, so nothing is mutated before hydration.
 * Without JS (or with reduced motion) every element stays at its final state.
 */
export function MotionBoot() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let revealObs: IntersectionObserver | null = null;
    let raf1 = 0;
    let raf2 = 0;

    function startReveals() {
      const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
      if (!els.length) return;
      revealObs = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              e.target.classList.add("is-in");
              revealObs?.unobserve(e.target);
            }
          }
        },
        { threshold: 0.18, rootMargin: "0px 0px -10% 0px" },
      );
      els.forEach((el) => revealObs?.observe(el));
    }

    function init() {
      if (reduce.matches) {
        root.classList.remove("motion-ok", "hero-in");
        document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => el.classList.add("is-in"));
        return;
      }
      root.classList.add("motion-ok");
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => root.classList.add("hero-in"));
      });
      startReveals();
    }

    function teardown() {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      revealObs?.disconnect();
      revealObs = null;
    }

    init();

    function onReduceChange() {
      teardown();
      init();
    }
    reduce.addEventListener("change", onReduceChange);

    return () => {
      reduce.removeEventListener("change", onReduceChange);
      teardown();
    };
  }, [pathname]);

  return null;
}
