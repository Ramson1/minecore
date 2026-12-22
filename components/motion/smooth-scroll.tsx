"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { loadScrollFx, type ScrollFx } from "@/lib/motion/scroll-fx";
import { scrollState } from "@/lib/motion/scroll";

let lenisInstance: { scrollTo: (target: string | number, opts?: Record<string, unknown>) => void } | null = null;

/**
 * Routes that get smooth scrolling + scroll-driven motion. Reading routes
 * (`/faq`, `/legal/*`) and the app dashboards keep native scroll.
 */
const MOTION_ROUTES = ["/", "/machines", "/how-it-works", "/about", "/contact"];

function allowsMotion(pathname: string | null): boolean {
  if (!pathname) return false;
  return MOTION_ROUTES.some((r) => pathname === r || (r !== "/" && pathname.startsWith(`${r}/`)));
}

/** Smooth-scroll to a selector or offset from anywhere. Falls back to native scroll. */
export function scrollToTarget(target: string | number, offset = -80) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { offset, duration: 1.25 });
    return;
  }
  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: "auto" });
  } else {
    document.querySelector(target)?.scrollIntoView({ behavior: "auto" });
  }
}

type LenisLike = {
  scroll: number;
  velocity: number;
  raf: (time: number) => void;
  on: (event: string, cb: (e: unknown) => void) => void;
  resize: () => void;
  scrollTo: (target: string | number, opts?: Record<string, unknown>) => void;
  destroy: () => void;
};

/**
 * Scroll engine for the marketing surface:
 * - Lenis smooth scrolling driven by GSAP's ticker (one RAF loop)
 * - ScrollTrigger updated from Lenis' scroll event
 * - one pointer listener feeding the WebGL scene
 * - route changes reset scroll and re-measure triggers
 * Reduced-motion visitors get native scrolling and the motion chunks are never requested.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (!allowsMotion(pathname)) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    let cancelled = false;
    let lenis: LenisLike | null = null;
    let tick: ((time: number) => void) | null = null;
    let fx: ScrollFx | null = null;

    const onPointer = (e: PointerEvent) => {
      scrollState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollState.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    (async () => {
      const [mod, loaded] = await Promise.all([import("lenis"), loadScrollFx()]);
      if (cancelled) return;
      fx = loaded;
      const Lenis = mod.default;
      lenis = new Lenis({
        duration: 1.1,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.4,
        syncTouch: false,
      }) as unknown as LenisLike;
      lenisInstance = lenis;
      lenis.on("scroll", (e: unknown) => {
        const l = e as LenisLike;
        scrollState.y = l.scroll;
        scrollState.velocity = l.velocity;
        fx?.ScrollTrigger.update();
      });
      tick = (time: number) => lenis?.raf(time * 1000);
      fx.gsap.ticker.add(tick);
      fx.gsap.ticker.lagSmoothing(0);
      document.documentElement.classList.add("lenis-active");
      fx.ScrollTrigger.refresh();
    })();

    return () => {
      cancelled = true;
      window.removeEventListener("pointermove", onPointer);
      if (lenis && fx && tick) {
        fx.gsap.ticker.remove(tick);
        lenis.destroy();
      }
      lenisInstance = null;
      lenis = null;
      document.documentElement.classList.remove("lenis-active");
    };
  }, [pathname]);

  // Client-side navigation: new page starts at the top; triggers re-measure once painted.
  useEffect(() => {
    scrollState.y = 0;
    scrollState.velocity = 0;
    const id = window.setTimeout(() => {
      if (!allowsMotion(pathname)) return;
      loadScrollFx()
        .then(({ ScrollTrigger }) => {
          window.scrollTo(0, 0);
          ScrollTrigger.refresh();
        })
        .catch(() => {});
    }, 120);
    return () => window.clearTimeout(id);
  }, [pathname]);

  // Re-measure after webfonts settle: line-height shifts change pinned distances.
  useEffect(() => {
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled || !allowsMotion(pathname)) return;
        loadScrollFx()
          .then(({ ScrollTrigger }) => ScrollTrigger.refresh())
          .catch(() => {});
      });
    }
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
