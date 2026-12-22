"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProcessStep {
  n: string;
  title: string;
  body: string;
  points?: string[];
}

/**
 * Sticky 4-step narrative (P8). Desktop: pinned left chapter list + 72vh
 * panels that cross-fade as the active step changes. Below lg: a plain
 * numbered stack. Static and fully readable with no JS or reduced motion.
 */
export function ProcessSteps({
  eyebrow,
  title,
  description,
  steps,
  footnote,
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  steps: ProcessStep[];
  footnote?: React.ReactNode;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        let best: { idx: number; dist: number } | null = null;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const idx = Number((e.target as HTMLElement).dataset.stepIndex ?? 0);
          const rect = e.boundingClientRect;
          const dist = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
          if (!best || dist < best.dist) best = { idx, dist };
        }
        if (best) setActive(best.idx);
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );
    panelRefs.current.forEach((el) => {
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [steps.length]);

  function goTo(i: number) {
    const el = panelRefs.current[i];
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  return (
    <section className={cn("on-dark relative overflow-hidden bg-[#091B2E]", className)}>
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-24">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <p className="eyebrow-mono text-champagne">{eyebrow}</p>
            <h2 className="h-section mt-4 text-white">{title}</h2>
            {description && <p className="mt-4 max-w-md text-[16px] leading-[1.6] text-[#C3CFDD]">{description}</p>}

            <div className="mt-8 hidden h-px w-full overflow-hidden bg-white/10 lg:block" aria-hidden="true">
              <div
                className="step-progress h-px w-full bg-champagne"
                style={{ transform: `scaleX(${(active + 1) / steps.length})` }}
              />
            </div>

            <ol className="mt-5 hidden space-y-1 lg:block">
              {steps.map((s, i) => (
                <li key={s.n}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={i === active ? "step" : undefined}
                    className={cn(
                      "flex w-full items-start gap-4 rounded-r-xl border-l-[3px] py-3 pl-4 pr-3 text-left transition-colors duration-200",
                      i === active
                        ? "border-champagne bg-white/[0.04]"
                        : "border-transparent hover:bg-white/[0.03]",
                    )}
                  >
                    <span
                      className={cn(
                        "pt-1 font-mono text-[12px] font-semibold",
                        i === active ? "text-champagne" : "text-[#7C8DA3]",
                      )}
                    >
                      {s.n}
                    </span>
                    <span
                      className={cn(
                        "font-display text-[16px] font-semibold leading-snug",
                        i === active ? "text-white" : "text-[#C3CFDD]/70",
                      )}
                    >
                      {s.title}
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            {footnote && <p className="mt-8 hidden max-w-sm text-[13px] leading-relaxed text-[#8FA0B6] lg:block">{footnote}</p>}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="space-y-8 sm:space-y-16 lg:space-y-24">
            {steps.map((s, i) => (
              <div
                key={s.n}
                ref={(el) => {
                  panelRefs.current[i] = el;
                }}
                data-step-index={i}
                className={cn("step-panel scroll-mt-28 lg:flex lg:min-h-[72vh] lg:flex-col lg:justify-center", i === active && "is-active")}
              >
                <div className="rounded-3xl border border-white/10 bg-[#0D2238] p-6 sm:p-8">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-champagne">
                      Step {s.n}
                    </span>
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full bg-champagne transition-opacity duration-300",
                        i === active ? "opacity-100" : "opacity-30",
                      )}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-5 font-display text-[24px] font-bold leading-[1.15] tracking-[-0.02em] text-white sm:text-[30px]">
                    {s.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[16px] leading-[1.6] text-[#C3CFDD]">{s.body}</p>
                  {s.points && s.points.length > 0 && (
                    <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                      {s.points.map((p) => (
                        <li
                          key={p}
                          className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[13.5px] leading-snug text-white/85"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-champagne" strokeWidth={2.2} />
                          {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
          {footnote && <p className="mt-6 text-[13px] leading-relaxed text-[#8FA0B6] lg:hidden">{footnote}</p>}
        </div>
      </div>
    </section>
  );
}
