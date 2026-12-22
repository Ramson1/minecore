import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface LogoProps {
  href?: string;
  onDark?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  compact?: boolean;
  ariaLabel?: string;
}

const SIZE_H = {
  sm: "h-7",
  md: "h-8",
  lg: "h-9",
  xl: "h-12",
  "2xl": "h-14",
};
const SIZE_W = {
  sm: "w-7",
  md: "w-8",
  lg: "w-9",
  xl: "w-12",
  "2xl": "w-14",
};
const TEXT_SIZE = {
  sm: "text-[12px]",
  md: "text-[16px]",
  lg: "text-[20px]",
  xl: "text-[24px]",
  "2xl": "text-[25px]",
};
const MT_TEXT = {
  sm: "text-[9.5px]",
  md: "text-[11.5px]",
  lg: "text-[13.5px]",
  xl: "text-[11.5px]",
  "2xl": "text-[12px]",
};

export function LogoMark({ className }: { className?: string }) {
  // Unique gradient ids per instance: a hidden copy of the logo (for example the
  // desktop sidebar on mobile) must not shadow the gradients of a visible copy.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const navyId = `mc-mark-navy-${uid}`;
  const goldId = `mc-mark-gold-${uid}`;
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-9 w-9 shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={navyId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1B5488" />
          <stop offset="0.55" stopColor="#102A46" />
          <stop offset="1" stopColor="#091B2E" />
        </linearGradient>
        <linearGradient id={goldId} x1="11" y1="9" x2="30" y2="31" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F0D89E" />
          <stop offset="0.5" stopColor="#D9B66F" />
          <stop offset="1" stopColor="#B58A4A" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="12" fill={`url(#${navyId})`} />
      <rect x="1" y="1" width="38" height="38" rx="12" stroke="rgba(217,182,111,0.45)" strokeWidth="1" />
      <path
        d="M9.5 27.5V14.2L15.6 20l4.4-5.2 4.4 5.2 6.1-5.8v13.3l-6.1-4.4-4.4 4.7-4.4-4.7-6.1 4.4Z"
        fill={`url(#${goldId})`}
      />
      <circle cx="20" cy="12.4" r="1.9" fill="#0B1F35" stroke="#E8CE95" strokeWidth="1" />
    </svg>
  );
}

export function Logo({
  onDark = false,
  href = "/",
  compact = false,
  size = "md",
  className,
  ariaLabel,
}: {
  onDark?: boolean;
  href?: string;
  compact?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  ariaLabel?: string;
}) {
  const sH = SIZE_H[size];
  const sW = SIZE_W[size];
  const tSize = TEXT_SIZE[size];
  const mSize = MT_TEXT[size];

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg",
        { "justify-center": size === "lg" },
        className,
      )}
    >
      <LogoMark className={cn(sH, sW)} />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              `font-display ${tSize} font-extrabold tracking-[-0.03em]`,
              onDark ? "text-white" : "text-navy",
            )}
          >
            Mine<span className={onDark ? "text-champagne" : "text-gold"}>Core</span>
          </span>
          <span
            className={cn(
              `mt-0.5 ${mSize} font-semibold uppercase tracking-[0.22em]`,
              onDark ? "text-white/50" : "text-muted-strong",
            )}
          >
            Mining Power
          </span>
        </span>
      )}
    </Link>
  );
}