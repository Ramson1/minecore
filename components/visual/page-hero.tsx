import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Parallax } from "@/components/scroll/scroll-fx";
import { Photo, PhotoCaption } from "@/components/visual/photo";
import { PHOTOS, type PhotoKey } from "@/lib/visual/photos";
import { cn } from "@/lib/utils";

/**
 * Compact photographic inner-page hero: navy duotone photo, mono eyebrow,
 * page H1 with optional serif italic accent phrase, lead and actions.
 */
export function PageHero({
  photo = "facility-rack-rows",
  eyebrow,
  title,
  accent,
  description,
  actions,
  crumb,
  caption = true,
  parallax = true,
  children,
  className,
}: {
  photo?: PhotoKey;
  eyebrow?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  crumb?: { href: string; label: string };
  caption?: boolean;
  /** Set `false` on reading routes (`/faq`, `/legal/*`) to skip the Parallax wrapper so its lazy gsap/ScrollTrigger loader never runs. */
  parallax?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("on-dark relative isolate overflow-hidden bg-[#091B2E]", className)}>
      <div className="absolute inset-0 -z-10">
        {parallax ? (
          <Parallax speed={5}>
            <Photo photo={photo} priority sizes="100vw" />
          </Parallax>
        ) : (
          <Photo photo={photo} priority sizes="100vw" />
        )}
      </div>
      <div className="hero-scrim-soft absolute inset-0 -z-10" aria-hidden="true" />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(9,27,46,0.55)_0%,rgba(9,27,46,0)_35%,rgba(9,27,46,0.35)_100%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1280px] px-4 pb-12 pt-32 sm:px-6 sm:pb-16 sm:pt-40 lg:px-10 lg:pb-20 lg:pt-44">
        {crumb && (
          <div className="mb-7 flex items-center gap-2 font-mono text-[11.5px] font-medium uppercase tracking-[0.1em] text-white/55">
            <Link href={crumb.href} className="inline-flex items-center gap-1.5 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> {crumb.label}
            </Link>
            <ChevronRight className="h-3 w-3 opacity-50" aria-hidden="true" />
          </div>
        )}
        {eyebrow && <p className="eyebrow-mono text-champagne">{eyebrow}</p>}
        <h1 className="h-page mt-4 max-w-4xl text-white">
          {title}
          {accent && (
            <>
              {" "}
              <span className="block font-serif font-normal italic tracking-[-0.01em] text-champagne">{accent}</span>
            </>
          )}
        </h1>
        {description && (
          <p className="mt-5 max-w-[58ch] text-[17px] leading-[1.55] text-[#C3CFDD] sm:text-[18px]">{description}</p>
        )}
        {actions && <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div>}
        {children}
        {caption && (
          <div className="mt-9">
            <PhotoCaption onDark>{PHOTOS[photo].caption}</PhotoCaption>
          </div>
        )}
      </div>
    </section>
  );
}
