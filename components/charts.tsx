import { cn, compactUsd, formatUsd } from "@/lib/utils";

export interface ChartPoint {
  label: string;
  value: number;
}

function niceMax(value: number) {
  if (value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const f = value / base;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * base;
}

function smoothPath(points: Array<[number, number]>) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

const TONES = {
  royal: { stroke: "#174b78", from: "rgba(23,75,120,0.28)", to: "rgba(23,75,120,0.02)", dot: "#174b78" },
  gold: { stroke: "#b58a4a", from: "rgba(217,182,111,0.40)", to: "rgba(217,182,111,0.02)", dot: "#b58a4a" },
  success: { stroke: "#16a36a", from: "rgba(22,163,106,0.26)", to: "rgba(22,163,106,0.02)", dot: "#16a36a" },
} as const;

/* ------------------------------------------------------------------ */
/* Area chart — pure SVG, server-renderable                            */
/* ------------------------------------------------------------------ */

export function AreaChart({
  data,
  height = 210,
  tone = "royal",
  label = "Trend chart",
  format = "usd",
  emptyLabel = "No data for this period.",
  className,
}: {
  data: ChartPoint[];
  height?: number;
  tone?: keyof typeof TONES;
  label?: string;
  format?: "usd" | "usdCompact" | "number";
  emptyLabel?: string;
  className?: string;
}) {
  if (!data.length || data.every((d) => d.value === 0)) {
    return (
      <div
        className={cn("flex items-center justify-center rounded-xl border border-dashed border-line bg-[#fafbfd] text-[13px] text-muted-strong", className)}
        style={{ height }}
      >
        {emptyLabel}
      </div>
    );
  }

  const W = 760;
  const H = height;
  const padL = 8;
  const padR = 8;
  const padT = 14;
  const padB = 26;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const x = (i: number) => padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - (Math.max(0, v) / max) * innerH;
  const pts = data.map((d, i) => [x(i), y(d.value)] as [number, number]);
  const line = smoothPath(pts);
  const area = `${line} L ${x(data.length - 1).toFixed(2)} ${(padT + innerH).toFixed(2)} L ${x(0).toFixed(2)} ${(padT + innerH).toFixed(2)} Z`;
  const t = TONES[tone];
  const gid = `area-${tone}-${data.length}-${Math.round(max)}`;
  const fmt = (v: number) =>
    format === "usdCompact" ? compactUsd(v) : format === "number" ? String(Math.round(v)) : formatUsd(v, { cents: false });
  const tickIdx = Array.from(new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]));

  return (
    <div className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${label}. Peak ${fmt(max)}.`} preserveAspectRatio="none">
        <title>{label}</title>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.from} />
            <stop offset="100%" stopColor={t.to} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={padL} x2={W - padR} y1={padT + innerH * (1 - f)} y2={padT + innerH * (1 - f)} stroke="#e8edf3" strokeWidth="1" strokeDasharray="3 5" />
        ))}
        <line x1={padL} x2={W - padR} y1={padT + innerH} y2={padT + innerH} stroke="#dbe3ec" strokeWidth="1" />
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={t.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4" fill="#fff" stroke={t.dot} strokeWidth="2.4" />
        {tickIdx.map((i) => (
          <text key={i} x={Math.min(Math.max(x(i), 26), W - 26)} y={H - 6} textAnchor="middle" fontSize="11" fill="#56657a">
            {data[i].label}
          </text>
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bar chart                                                           */
/* ------------------------------------------------------------------ */

export function BarChart({
  data,
  height = 200,
  label = "Bar chart",
  format = "usdCompact",
  tone = "royal",
  emptyLabel = "Nothing to chart yet.",
  className,
}: {
  data: ChartPoint[];
  height?: number;
  label?: string;
  format?: "usd" | "usdCompact" | "number";
  tone?: "royal" | "gold" | "success";
  emptyLabel?: string;
  className?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 0);
  if (!data.length || max <= 0) {
    return (
      <div className={cn("flex items-center justify-center rounded-xl border border-dashed border-line bg-[#fafbfd] text-[13px] text-muted-strong", className)} style={{ height }}>
        {emptyLabel}
      </div>
    );
  }
  const fills: Record<string, string> = {
    royal: "bg-gradient-to-t from-[#174b78] to-[#3f8fd4]",
    gold: "bg-gradient-to-t from-[#b58a4a] to-[#e2c281]",
    success: "bg-gradient-to-t from-[#0f7a50] to-[#2fc48a]",
  };
  const fmt = (v: number) => (format === "usdCompact" ? compactUsd(v) : format === "number" ? String(Math.round(v)) : formatUsd(v, { cents: false }));
  return (
    <div className={cn("flex w-full items-end gap-2", className)} style={{ height }} role="img" aria-label={`${label}. Highest ${fmt(max)}.`}>
      {data.map((d) => (
        <div key={d.label} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[10.5px] font-semibold text-muted-strong num opacity-0 transition group-hover:opacity-100">{fmt(d.value)}</span>
          <div
            className={cn("w-full max-w-[46px] rounded-t-[6px] transition-all duration-300", fills[tone])}
            style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
            title={`${d.label}: ${fmt(d.value)}`}
          />
          <span className="max-w-full truncate text-[10.5px] text-muted-strong">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Donut chart                                                         */
/* ------------------------------------------------------------------ */

const DONUT_COLORS = ["#174b78", "#d9b66f", "#2e9c76", "#5b7fb0", "#b58a4a", "#6d5bd0", "#d98c5f"];

export function DonutChart({
  slices,
  size = 168,
  thickness = 16,
  centerLabel,
  centerValue,
  className,
}: {
  slices: Array<{ label: string; value: number }>;
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  className?: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const top = slices.filter((s) => s.value > 0).slice(0, 7);
  return (
    <div className={cn("flex flex-col items-center gap-5 sm:flex-row", className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Distribution: ${top.map((s) => `${s.label} ${total ? Math.round((s.value / total) * 100) : 0}%`).join(", ")}`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f6" strokeWidth={thickness} />
          {total > 0 &&
            top.map((s, i) => {
              const len = (s.value / total) * c;
              const el = (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                  strokeWidth={thickness}
                  strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        {(centerValue || centerLabel) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerValue && <span className="font-display text-[19px] font-extrabold tracking-tight text-ink num">{centerValue}</span>}
            {centerLabel && <span className="mt-0.5 max-w-[88px] text-[10.5px] font-medium uppercase tracking-wider text-muted-strong">{centerLabel}</span>}
          </div>
        )}
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {top.map((s, i) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-[12.5px]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className="truncate text-ink">{s.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-muted-strong num">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
        {!top.length && <li className="text-[12.5px] text-muted-strong">No activity yet.</li>}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

export function Sparkline({ values, tone = "#174b78", className }: { values: number[]; tone?: string; className?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cn("h-7 w-full", className)} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={tone} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
