import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { PHOTOS, machinePhoto, type PhotoKey } from "@/lib/visual/photos";
import type { MachineArt } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Local, next/image-optimised photo. Parent must be positioned.
 * grade: "dark" = navy duotone grade for hero / dark bands,
 *        "card" = lighter grade for photos on light card surfaces,
 *        "none" = no filter.
 */
export function Photo({
  photo,
  alt,
  sizes = "100vw",
  priority = false,
  grade = "dark",
  className,
  imgClassName,
  brightness,
}: {
  photo: PhotoKey;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  grade?: "dark" | "card" | "none";
  className?: string;
  imgClassName?: string;
  brightness?: number;
}) {
  const p = PHOTOS[photo];
  return (
    <Image
      src={p.src}
      alt={alt ?? p.alt}
      fill
      sizes={sizes}
      preload={priority}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={cn(
        "object-cover",
        grade === "dark" && "photo-grade",
        grade === "card" && "photo-card",
        imgClassName,
        className,
      )}
      style={brightness !== undefined ? ({ "--photo-brightness": brightness } as CSSProperties) : undefined}
    />
  );
}

/** Hardware photo for a machine (illustrative — never captioned as the exact model). */
export function HardwarePhoto({
  machine,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  grade = "card",
  className,
  imgClassName,
}: {
  machine: { slug: string; art: MachineArt };
  sizes?: string;
  grade?: "dark" | "card" | "none";
  className?: string;
  imgClassName?: string;
}) {
  return (
    <Photo
      photo={machinePhoto(machine)}
      sizes={sizes}
      grade={grade}
      className={className}
      imgClassName={imgClassName}
    />
  );
}

/** Mono caption that must accompany illustrative stock photos. */
export function PhotoCaption({
  children,
  onDark = false,
  className,
}: {
  children: ReactNode;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em]",
        onDark ? "text-[#8FA0B6]" : "text-muted",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("inline-block h-1 w-1 rounded-full", onDark ? "bg-champagne/80" : "bg-[#B58A4A]")}
      />
      {children}
    </span>
  );
}
