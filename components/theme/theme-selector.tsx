"use client";

import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { useTheme, type ThemeChoice } from "@/components/theme/theme-provider";

const OPTIONS: Array<{
  value: ThemeChoice;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    value: "auto",
    label: "Auto",
    description: "Follow your device setting.",
    icon: Monitor,
  },
  {
    value: "light",
    label: "Light",
    description: "Bright surfaces with navy text.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Midnight surfaces with gold accents.",
    icon: Moon,
  },
];

export function ThemeSelector() {
  const { choice, setChoice } = useTheme();

  return (
    <div>
      <div role="radiogroup" aria-label="Dashboard theme" className="grid gap-3 sm:grid-cols-3">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = choice === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setChoice(option.value)}
              className={cn(
                "relative flex min-h-[104px] min-w-0 flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-[background-color,border-color,box-shadow] duration-200 sm:p-4",
                selected
                  ? "border-[#d9b66f]/70 bg-[var(--mc-btn-gold-bg)] shadow-[0_18px_36px_-24px_rgba(181,138,74,0.7)]"
                  : "border-line bg-[var(--mc-card)] hover:border-[#d9b66f]/45",
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl border",
                  selected
                    ? "border-[#d9b66f]/45 bg-gradient-to-br from-[#efd8a8] via-[#d9b66f] to-[#b58a4a] text-[#091b2e]"
                    : "border-line bg-[var(--mc-tile)] text-[var(--mc-icon)]",
                )}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={2} />
              </span>
              <span className="mt-1 font-display text-[14px] font-bold text-ink">{option.label}</span>
              <span className="text-[11.5px] leading-snug text-muted-strong">{option.description}</span>
              {selected && (
                <span
                  className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--mc-btn-gold-fg)] text-[var(--mc-card)]"
                  aria-hidden="true"
                >
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-muted-strong">
        Your theme is saved on this device only. Auto uses your device light or dark setting.
      </p>
    </div>
  );
}
