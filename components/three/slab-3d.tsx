"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { prefersReducedMotion, supportsWebGL } from "@/lib/motion/scroll";

const SlabCanvas = dynamic(() => import("./slab-canvas"), { ssr: false, loading: () => null });

/**
 * Lazy WebGL hardware slab for the machine-detail hero figure.
 * Poster photo stays underneath; the canvas fades in over an opaque navy plate
 * only on desktop-sized viewports with WebGL and motion allowed.
 */
export function Slab3D({ src }: { src: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion() || !supportsWebGL()) return;
    if (window.matchMedia("(max-width: 1023px)").matches) return;

    const id = window.setTimeout(() => setReady(true), 80);
    const reveal = window.setTimeout(() => setVisible(true), 900);

    const el = ref.current;
    let io: IntersectionObserver | null = null;
    if (el) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) setActive(e.isIntersecting);
        },
        { threshold: 0.01 },
      );
      io.observe(el);
    }

    return () => {
      window.clearTimeout(id);
      window.clearTimeout(reveal);
      io?.disconnect();
    };
  }, []);

  if (!ready) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={[
        "absolute inset-0 z-10 bg-[radial-gradient(120%_100%_at_50%_38%,#12304f_0%,#0a1c30_58%,#071628_100%)] transition-opacity duration-700",
        visible ? "opacity-100" : "opacity-0",
      ].join(" ")}
    >
      <SlabCanvas src={src} active={active} />
    </div>
  );
}
