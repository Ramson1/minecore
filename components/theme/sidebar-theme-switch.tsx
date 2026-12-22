"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { useTheme, type ThemeChoice } from "@/components/theme/theme-provider";

const OPTIONS: Array<{ value: ThemeChoice; label: string; icon: LucideIcon }> = [
  { value: "auto", label: "Auto", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export function SidebarThemeSwitch() {
  const { choice, setChoice } = useTheme();

  return (
    <div className="border-t border-[var(--mc-side-border)] px-4 pt-4 pb-1">
      <p className="mb-2 px-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[var(--mc-side-faint)]">
        Theme
      </p>
      <div
        role="radiogroup"
        aria-label="Dashboard theme"
        className="flex items-stretch gap-1 rounded-xl border border-[var(--mc-side-card-border)] bg-[var(--mc-side-card)] p-1"
      >
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = choice === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              title={`${option.label} theme`}
              onClick={() => setChoice(option.value)}
              className={cn(
                "flex min-h-10 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-semibold leading-none transition-colors",
                selected
                  ? "bg-[var(--mc-side-active-bg)] text-[var(--mc-side-active-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  : "text-[var(--mc-side-muted)] hover:bg-[var(--mc-side-hover)] hover:text-[var(--mc-side-text)]",
              )}
            >
              <Icon className="h-[15px] w-[15px]" strokeWidth={1.9} aria-hidden="true" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
