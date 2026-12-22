/**
 * Frame-rate scroll state shared between DOM choreography and the WebGL scene.
 * Plain mutable module: written once per scroll frame, read inside `useFrame`
 * or GSAP tickers — never through React state, so scrolling costs zero renders.
 */
export interface ScrollState {
  /** Smoothed scroll position in px (0 at top of document). */
  y: number;
  /** Scroll velocity in px/frame, signed. */
  velocity: number;
  /** Normalised pointer position, -1…1 on both axes, origin at viewport centre. */
  pointerX: number;
  pointerY: number;
}

export const scrollState: ScrollState = {
  y: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
};

/**
 * Per-stage scroll progress, 0…1. Written by ScrollTrigger scrub callbacks,
 * read inside `useFrame`. Keyed by stage id ("hero", "fleet", …).
 */
export const stageProgress: Record<string, number> = {};

export function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Frame-rate independent damping factor. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/** True when the visitor asked for reduced motion or the device reports it. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Cheap capability probe used before mounting a WebGL canvas. */
export function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}
