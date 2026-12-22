import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { Parallax } from "@/components/scroll/scroll-fx";
import { Photo, PhotoCaption } from "@/components/visual/photo";
import type { PhotoKey } from "@/lib/visual/photos";
import { cn } from "@/lib/utils";

/**
 * Midnight CTA slab (radius 40px top), photography at low opacity under a
 * navy gradient, one gold action + optional ghost action. Sits flush above
 * the midnight footer.
 */
export function CtaBand({
  eyebrow,
  title,
  accent,
  body,
  primary,
  secondary,
  photo = "facility-data-hall-blue",
  footnote,
  parallax = true,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  body?: ReactNode;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  photo?: PhotoKey;
  footnote?: ReactNode;
  /** Set `false` on reading routes (`/faq`, `/legal/*`) to skip the Parallax wrapper so its lazy gsap/ScrollTrigger loader never runs. */
  parallax?: boolean;
  className?: string;
}) {
  return (
    <section className={cn("on-dark relative isolate mt-16 overflow-hidden rounded-t-[32px] bg-[#091B2E] sm:mt-20 sm:rounded-t-[40px]", className)}>
      <div className="absolute inset-0 -z-10 opacity-[0.16]" aria-hidden="true">
        {parallax ? (
          <Parallax speed={5}>
            <Photo photo={photo} grade="none" sizes="100vw" />
          </Parallax>
        ) : (
          <Photo photo={photo} grade="none" sizes="100vw" />
        )}
      </div>
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgba(9,27,46,0.94)_0%,rgba(16,42,70,0.88)_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(600px_320px_at_18%_0%,rgba(23,75,120,0.55),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-[1280px] flex-col gap-8 px-4 pb-14 pt-14 sm:px-6 sm:pb-16 sm:pt-16 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:pb-20 lg:pt-20">
        <div className="max-w-3xl">
          {eyebrow && <p className="eyebrow-mono text-champagne">{eyebrow}</p>}
          <h2 className="h-section mt-4 text-white">
            {title}
            {accent && (
              <>
                {" "}
                <span className="font-serif font-normal italic tracking-[-0.01em] text-champagne">{accent}</span>
              </>
            )}
          </h2>
          {body && <p className="mt-4 max-w-xl text-[16px] leading-[1.6] text-[#C3CFDD]">{body}</p>}
          {footnote && <div className="mt-5 text-[13px] leading-relaxed text-[#8FA0B6]">{footnote}</div>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <ButtonLink href={primary.href} variant="gold" size="lg">
            {primary.label}
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          {secondary && (
            <ButtonLink href={secondary.href} variant="dark" size="lg">
              {secondary.label}
            </ButtonLink>
          )}
        </div>
      </div>
      <div className="relative mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 pb-5 sm:px-6 lg:px-10">
        <PhotoCaption onDark>{`Illustrative · data-centre environment`}</PhotoCaption>
      </div>
    </section>
  );
}
