"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const AisleCanvas = dynamic(() => import("./aisle-canvas"), { ssr: false, loading: () => null });

/**
 * Mounts the WebGL data-hall canvas only when the hero is on screen and the
 * main thread is idle. Pauses the render loop whenever the stage scrolls away.
 */
export function Aisle3D() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [quality, setQuality] = useState<"high" | "low">("high");

  useEffect(() => {
    const id = window.setTimeout(() => {
      const cores = navigator.hardwareConcurrency ?? 4;
      setQuality(cores >= 8 && window.devicePixelRatio <= 2 ? "high" : "low");
      setReady(true);
    }, 60);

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
      io?.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="absolute inset-0" aria-hidden="true">
      {ready && <AisleCanvas active={active} quality={quality} />}
    </div>
  );
}
