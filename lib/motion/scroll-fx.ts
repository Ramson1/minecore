/**
 * Lazy GSAP + ScrollTrigger loader.
 * Imported by scroll-driven components so the ~50 KB motion runtime is only
 * fetched on routes that actually animate — never on `/faq`, `/legal/*`,
 * auth or app routes.
 */
export type ScrollFx = {
  gsap: (typeof import("gsap"))["gsap"];
  ScrollTrigger: (typeof import("gsap/ScrollTrigger"))["default"];
};

let pending: Promise<ScrollFx> | null = null;

export function loadScrollFx(): Promise<ScrollFx> {
  if (!pending) {
    pending = Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, s]) => {
      const gsap = g.gsap;
      const ScrollTrigger = s.default;
      gsap.registerPlugin(ScrollTrigger);
      return { gsap, ScrollTrigger };
    });
  }
  return pending;
}
