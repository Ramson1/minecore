"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, BadgeCheck, ChevronsDown } from "lucide-react";

import { Aisle3D } from "@/components/three/aisle-3d";
import { ButtonLink } from "@/components/ui";
import { Photo, PhotoCaption } from "@/components/visual/photo";
import { SpecTicker } from "@/components/visual/ticker";
import { loadScrollFx } from "@/lib/motion/scroll-fx";
import { prefersReducedMotion, stageProgress, supportsWebGL } from "@/lib/motion/scroll";

export interface HeroChip {
  label: string;
  value: string;
  sub: string;
}

function delay(ms: number): CSSProperties {
  return { "--d": `${ms}ms` } as CSSProperties;
}

/**
 * Landing hero.
 * - Desktop + WebGL + motion allowed: 300vh scroll stage. The camera dollies
 *   through a WebGL data hall while the headline scrolls out and a second
 *   statement fades in — all scrubbed by ScrollTrigger from one timeline.
 * - Mobile / reduced motion / no WebGL: static photographic hero, no pinning.
 */
export function Hero({ chips, tickerItems }: { chips: HeroChip[]; tickerItems: string[] }) {
  const [mode, setMode] = useState<"static" | "3d">("static");
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const actRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !supportsWebGL()) return;
    if (window.matchMedia("(max-width: 767px)").matches) return;
    // Deferred one frame: capability probes stay out of SSR and out of the
    // synchronous effect body (no cascading render on mount).
    const id = window.requestAnimationFrame(() => setMode("3d"));
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (mode !== "3d") return;

    const stage = stageRef.current;
    const copy = copyRef.current;
    const act = actRef.current;
    const cue = cueRef.current;
    if (!stage || !copy || !act || !cue) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    loadScrollFx().then(({ gsap }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            onUpdate: (self) => {
              stageProgress.hero = self.progress;
            },
            onRefresh: (self) => {
              stageProgress.hero = self.progress;
            },
          },
        });

        tl.to(copy, { autoAlpha: 0, y: -90, duration: 0.2 }, 0.03)
          .to(cue, { autoAlpha: 0, duration: 0.06 }, 0.03)
          .fromTo(act, { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.14 }, 0.36)
          .to(act, { autoAlpha: 0, y: -60, duration: 0.12 }, 0.84);
      }, stage);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
      stageProgress.hero = 0;
    };
  }, [mode]);

  const copy = (
    <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-12 lg:gap-8 lg:py-10">
      <div className="lg:col-span-7">
        <p className="hero-fade eyebrow-mono text-champagne" style={delay(80)}>
          Hashrate rental platform
        </p>
        <h1 className="h-hero mt-5 text-white">
          <span className="hero-line">
            <span className="hero-rise" style={delay(140)}>
              Mining power,
            </span>
          </span>
          <span className="hero-line">
            <span
              className="hero-rise font-serif font-normal italic tracking-[-0.01em] text-champagne"
              style={delay(210)}
            >
              without the hardware.
            </span>
          </span>
        </h1>
        <p
          className="hero-fade mt-6 max-w-[52ch] text-[17px] leading-[1.6] text-[#C3CFDD] sm:text-[18px]"
          style={delay(360)}
        >
          MineCore owns and operates the mining hardware. You rent hashrate capacity through a fixed-term contract, see
          the full cost breakdown up front, and track estimated output from your own dashboard.
        </p>

        <div className="hero-fade mt-8 flex flex-wrap items-center gap-3" style={delay(460)}>
          <ButtonLink href="/machines" variant="gold" size="lg">
            Start renting
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink href="/how-it-works" variant="dark" size="lg">
            See how it works
          </ButtonLink>
        </div>

        <p
          className="hero-fade mt-5 flex items-start gap-2 text-[13px] leading-relaxed text-white/75"
          style={delay(520)}
        >
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" strokeWidth={2} />
          Contracts, payouts and machine specs visible in one dashboard.
        </p>
      </div>

      <div className="hero-fade flex flex-col gap-3 lg:col-span-4 lg:col-start-9" style={delay(560)}>
        {chips.map((chip) => (
          <div key={chip.label} className="glass-chip px-[18px] py-4">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/60">
              {chip.label}
            </p>
            <p className="mt-1.5 font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-white num">
              {chip.value}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#C3CFDD]/85 num">{chip.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );

  /* ---------------- Static / fallback hero ---------------- */
  if (mode === "static") {
    return (
      <section className="on-dark relative isolate overflow-hidden bg-[#091B2E]">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          <div className="hero-bg absolute inset-0">
            <Photo photo="hero-data-centre-aisle" priority sizes="100vw" />
          </div>
        </div>
        <div className="hero-scrim absolute inset-0 -z-10" aria-hidden="true" />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(9,27,46,0.78)_0%,rgba(9,27,46,0)_26%,rgba(9,27,46,0)_70%,rgba(9,27,46,0.6)_100%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex min-h-[clamp(620px,88svh,860px)] max-w-[1280px] flex-col px-4 pb-20 pt-40 sm:px-6 sm:pt-48 lg:px-10 lg:pt-52">
          {copy}
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10">
          <SpecTicker items={tickerItems} className="bg-[#07182a]/55" />
        </div>
      </section>
    );
  }

  /* ---------------- 3D scroll stage ---------------- */
  return (
    <section ref={stageRef} className="on-dark relative isolate h-[300vh] bg-[#060f1b]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <Aisle3D />

        {/* Legibility scrims over the WebGL frame */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_95%_at_18%_42%,rgba(6,15,27,0.88)_0%,rgba(6,15,27,0.5)_42%,rgba(6,15,27,0.02)_72%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,15,27,0.78)_0%,rgba(6,15,27,0)_20%,rgba(6,15,27,0)_70%,rgba(6,15,27,0.9)_100%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col px-4 pb-20 pt-28 sm:px-6 lg:px-10 lg:pt-32">
          <div ref={copyRef} className="flex min-h-0 flex-1 flex-col">
            {copy}
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20">
          <SpecTicker items={tickerItems} className="bg-[#06101d]/70" />
        </div>

        {/* Act two — scrubbed in as the camera descends the aisle */}
        <div
          ref={actRef}
          className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-[1280px] items-center px-4 opacity-0 sm:px-6 lg:px-10"
        >
          <div className="max-w-2xl">
            <p className="eyebrow-mono text-champagne">Inside the fleet</p>
            <p className="mt-5 font-display text-[clamp(2.1rem,1.3rem+3vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-white">
              The hardware is ours.
              <br />
              <span className="font-serif font-normal italic tracking-[-0.01em] text-champagne">
                The capacity is yours.
              </span>
            </p>
            <p className="mt-5 max-w-lg text-[15.5px] leading-[1.65] text-[#C3CFDD]">
              MineCore removes the operational burden of mining. You choose capacity, we run the machines, and every
              figure is tracked in your dashboard.
            </p>
            <div className="mt-6">
              <PhotoCaption onDark>3D illustration · data-centre environment</PhotoCaption>
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div
          ref={cueRef}
          className="pointer-events-none absolute bottom-[116px] right-5 z-20 hidden items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/55 sm:flex lg:right-10"
        >
          <ChevronsDown className="h-4 w-4 animate-bounce text-champagne" aria-hidden="true" />
          Scroll
        </div>
      </div>
    </section>
  );
}
