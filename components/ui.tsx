import Link from "next/link";
import { Children, Fragment, type ComponentProps, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, ArrowRight, Inbox, ShieldAlert } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { statusLabel, statusTone, TONE_CLASSES, type Tone } from "@/lib/constants";

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

export type ButtonVariant = "primary" | "gold" | "outline" | "ghost" | "soft" | "danger" | "dark" | "dangerSoft";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--mc-btn-primary-bg)] text-[var(--mc-btn-primary-fg)] border border-[var(--mc-btn-primary-border)] shadow-[0_20px_48px_-28px_rgba(16,42,70,0.55)] hover:bg-[var(--mc-btn-primary-bg-hover)] hover:border-[var(--mc-btn-primary-border-hover)] active:bg-[var(--mc-btn-primary-bg-active)]",
  gold:
    "bg-[var(--mc-btn-gold-bg)] text-[var(--mc-btn-gold-fg)] font-semibold border border-[var(--mc-btn-gold-border)] shadow-[0_16px_38px_-24px_rgba(181,138,74,0.35)] hover:bg-[var(--mc-btn-gold-bg-hover)] hover:border-[var(--mc-btn-gold-border-hover)] hover:text-[var(--mc-btn-gold-fg-hover)] active:bg-[var(--mc-btn-gold-bg-active)] active:text-[var(--mc-btn-gold-fg)]",
  outline:
    "border border-[var(--mc-btn-outline-border)] bg-[var(--mc-btn-outline-bg)] text-[var(--mc-btn-outline-fg)] hover:bg-[var(--mc-btn-outline-bg-hover)] hover:border-[var(--mc-btn-outline-border-hover)] shadow-[0_1px_2px_rgba(9,27,46,0.04)]",
  ghost:
    "text-[var(--mc-btn-ghost-fg)] hover:bg-[var(--mc-btn-ghost-bg-hover)] hover:text-[var(--mc-btn-ghost-fg-hover)]",
  soft:
    "bg-[var(--mc-btn-soft-bg)] text-[var(--mc-btn-soft-fg)] border border-[var(--mc-btn-soft-border)] hover:bg-[var(--mc-btn-soft-bg-hover)]",
  danger: "bg-[#c23f3f]/15 text-[#e88c8c] border border-[#c23f3f]/25 shadow-[0_16px_38px_-24px_rgba(194,63,63,0.30)] hover:bg-[#c23f3f]/25 hover:border-[#c23f3f]/45 hover:text-white active:bg-[#c23f3f]/18",
  dangerSoft: "bg-[#d94c4c]/10 text-[#a52e2e] border border-[#d94c4c]/20 hover:bg-[#d94c4c]/16",
  dark: "border border-white/12 bg-white/8 text-white hover:bg-white/[0.16] hover:border-white/[0.24]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-[13px] rounded-[10px] gap-1.5",
  md: "min-h-11 px-4 text-sm rounded-xl gap-2",
  lg: "min-h-12 px-5 text-[15px] rounded-xl gap-2",
  icon: "h-11 w-11 rounded-xl",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(
    "mc-btn",
    `mc-btn-${variant}`,
    "inline-flex items-center justify-center font-medium whitespace-normal select-none backdrop-blur-[10px] transition-[background-color,color,border-color,transform,box-shadow] duration-150 ease-[cubic-bezier(0.2,0.7,0.2,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 disabled:active:scale-100",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

/** Wrap text children in word spans so the customer theme can stack a
 *  two-word label on two lines (icon stays on the left). Other themes
 *  render the same spans inline, so the text is unchanged. */
export function renderButtonContent(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      const words = String(child).trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return null;
      return (
        <span className={words.length === 2 ? "mc-btn-label mc-btn-label-2" : "mc-btn-label"}>
          {words.map((word, i) => (
            <Fragment key={i}>
              <span className="mc-btn-word">{word}</span>
              {i < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </span>
      );
    }
    return child;
  });
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  children,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...props}>
      {renderButtonContent(children)}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {renderButtonContent(children)}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Card({
  className,
  children,
  ...props
}: ComponentProps<"div"> & { children: ReactNode }) {
  return (
    <div className={cn("card-surface", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
  icon: Icon,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-6", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[16px] font-bold tracking-[-0.015em] text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] leading-relaxed text-muted-strong">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badges & status                                                     */
/* ------------------------------------------------------------------ */

export function Badge({
  tone = "neutral",
  children,
  className,
  dot,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold leading-none ring-1 ring-inset whitespace-normal",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", tone === "neutral" ? "bg-[#8794a6]" : tone === "gold" ? "bg-gold" : "bg-current")} />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={statusTone(status)} dot className={className}>
      {statusLabel(status)}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Forms                                                               */
/* ------------------------------------------------------------------ */

export const inputClass = "field-input";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required && <span className="ml-0.5 text-[#b13232]" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 flex items-start gap-1 text-[12.5px] font-medium text-error-ink" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted-strong">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({
  className,
  invalid,
  ...props
}: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      className={cn("field-input", props.type === "number" && "num", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  ...props
}: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select className={cn("field-input", className)} aria-invalid={invalid || undefined} {...props}>
      {children}
    </select>
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return <textarea className={cn("field-input", className)} aria-invalid={invalid || undefined} {...props} />;
}

export function Checkbox({
  className,
  label,
  ...props
}: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-[13.5px] leading-relaxed text-ink", className)}>
      <input
        type="checkbox"
        className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer rounded-[5px] border-[#c3cedb] accent-[#174b78]"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

const ALERT_TONES: Record<string, string> = {
  info: "border-[#bcd7ef] bg-[#eef6fc] text-[#154a78]",
  success: "border-[#b7e2cd] bg-[#ecf8f2] text-[#0f6a46]",
  warning: "border-[#f0d7a8] bg-[#fdf6e9] text-[#7a5410]",
  error: "border-[#f0c0c0] bg-[#fdf0f0] text-[#9c2b2b]",
  neutral: "border-line bg-[#f8fafc] text-[#3a4a5d]",
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
  icon: Icon,
}: {
  tone?: "info" | "success" | "warning" | "error" | "neutral";
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  icon?: LucideIcon;
}) {
  const Fallback = tone === "warning" || tone === "error" ? AlertTriangle : ShieldAlert;
  const Ico = Icon ?? Fallback;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed", ALERT_TONES[tone], className)}>
      <Ico className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5 opacity-95")}>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef3f8] text-royal">
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </span>
      <h3 className="mt-3.5 font-display text-[15.5px] font-bold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted-strong">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Data display                                                        */
/* ------------------------------------------------------------------ */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-goldink">{eyebrow}</div>
        )}
        <h1 className="font-display text-[24px] font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted-strong">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  trend,
  className,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "gold" | "success" | "info" | "warning";
  trend?: { value: string; positive?: boolean };
  className?: string;
  href?: string;
}) {
  const iconTone: Record<string, string> = {
    default: "bg-[#eef3f8] text-royal",
    gold: "bg-[#f7efe0] text-[#8b683e]",
    success: "bg-[#e9f7f0] text-[#0f7a50]",
    info: "bg-[#eaf3fb] text-[#1d5f9e]",
    warning: "bg-[#fbf3e4] text-[#8a5d12]",
  };
  const inner = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-strong">{label}</span>
        {Icon && (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-[10px]", iconTone[tone])}>
            <Icon className="h-4 w-4" strokeWidth={1.9} />
          </span>
        )}
      </div>
      <div className="mt-2.5 font-display text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink num sm:text-[27px]">
        {value}
      </div>
      {(hint || trend) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-strong">
          {trend && (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
                trend.positive
                  ? "bg-[#16a36a]/10 text-[#0f7a50] ring-[#16a36a]/20"
                  : "bg-[#d94c4c]/10 text-[#b13232] ring-[#d94c4c]/20",
              )}
            >
              {trend.value}
            </span>
          )}
          {hint && <span className="leading-snug">{hint}</span>}
        </div>
      )}
    </>
  );
  const cls = cn("card-surface lc-kpi block p-4 sm:p-5", href && "transition-shadow hover:shadow-[0_18px_44px_-28px_rgba(16,42,70,0.35)]", className);
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Progress({
  value,
  className,
  tone = "royal",
}: {
  value: number;
  className?: string;
  tone?: "royal" | "gold" | "success" | "warning" | "error";
}) {
  const tones: Record<string, string> = {
    royal: "bg-gradient-to-r from-[#174b78] to-[#2e6ca3]",
    gold: "bg-gradient-to-r from-[#b58a4a] to-[#d9b66f]",
    success: "bg-[#16a36a]",
    warning: "bg-[#e5a13b]",
    error: "bg-[#d94c4c]",
  };
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[#e8edf3]", className)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", tones[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}

const AVATAR_TONES = [
  "bg-[#102a46] text-[#e8ce95]",
  "bg-[#174b78] text-white",
  "bg-[#efe2c8] text-[#7d5c28]",
  "bg-[#e3ecf4] text-[#154a78]",
  "bg-[#e6f2ec] text-[#156044]",
  "bg-[#f3e8e8] text-[#8c3232]",
  "bg-[#ece9f6] text-[#51439a]",
];

export function Avatar({
  name,
  tone = 0,
  size = "md",
  className,
}: {
  name: string;
  tone?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-[13px]",
    lg: "h-12 w-12 text-[15px]",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-tight ring-2 ring-white/70",
        AVATAR_TONES[Math.abs(tone) % AVATAR_TONES.length],
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-line", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

export function RiskNote({
  children,
  onDark = false,
  className,
}: {
  children?: ReactNode;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[12.5px] leading-relaxed",
        onDark
          ? "border-white/12 bg-white/[0.06] text-white/75"
          : "border-[#ecdcbd] bg-[#fbf7ef] text-[#6c5120]",
        className,
      )}
    >
      <ShieldAlert className={cn("mt-0.5 h-4 w-4 shrink-0", onDark ? "text-champagne" : "text-[#8b683e]")} strokeWidth={2} />
      <div>
        {children ?? (
          <>
            Mining outputs are variable and not guaranteed. Figures shown are illustrative estimates. Read the{" "}
            <Link href="/legal/mining-risk-disclosure" className="underline underline-offset-2 hover:no-underline">
              Mining Risk Disclosure
            </Link>{" "}
            before renting.
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Navigation helpers                                                  */
/* ------------------------------------------------------------------ */

export function TabLinks({
  tabs,
  className,
}: {
  tabs: Array<{ label: string; href: string; active?: boolean; count?: number }>;
  className?: string;
}) {
  return (
    <nav className={cn("no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1", className)} aria-label="Tabs">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium transition-colors",
            t.active
              ? "bg-navy text-white shadow-[0_8px_18px_-12px_rgba(16,42,70,0.8)]"
              : "text-muted-strong hover:bg-[#102a46]/6 hover:text-ink",
          )}
        >
          {t.label}
          {typeof t.count === "number" && (
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none num",
                t.active ? "bg-white/15 text-white" : "bg-[#e8edf3] text-muted-strong",
              )}
            >
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  onDark = false,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  onDark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <div
          className={cn(
            "eyebrow-mono mb-3.5",
            align === "center" && "justify-center",
            onDark ? "text-champagne" : "text-goldink",
          )}
        >
          {eyebrow}
        </div>
      )}
      <h2 className={cn("h-section", onDark ? "text-white" : "text-ink")}>{title}</h2>
      {description && (
        <p className={cn("mt-4 max-w-xl text-[16px] leading-[1.6]", align === "center" && "mx-auto", onDark ? "text-[#C3CFDD]" : "text-muted")}>
          {description}
        </p>
      )}
    </div>
  );
}

export function ArrowLink({
  href,
  children,
  onDark = false,
  className,
}: {
  href: string;
  children: ReactNode;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1.5 text-[13.5px] font-semibold transition-colors",
        onDark ? "text-champagne hover:text-white" : "text-royal hover:text-navy",
        className,
      )}
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={2.2} />
    </Link>
  );
}
