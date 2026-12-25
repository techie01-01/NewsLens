import type { ReactNode } from "react";

/* ---------------------------------------------------------------- */
/* Layout primitives                                                 */
/* ---------------------------------------------------------------- */

export function Panel({
  title,
  subtitle,
  icon,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`panel flex flex-col overflow-hidden ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 shrink-0 text-ember">{icon}</span>}
            <div className="min-w-0">
              <h2 className="truncate font-display text-[15px] font-semibold tracking-tight text-bone">
                {title}
              </h2>
              {subtitle && <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={`flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  accent = "#f2a33c",
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  accent?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="panel-inset relative overflow-hidden px-3.5 py-3">
      <span
        className="absolute inset-y-0 left-0 w-[2px]"
        style={{ background: accent, opacity: 0.75 }}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="label-xs">{label}</p>
        {icon && <span style={{ color: accent }}>{icon}</span>}
      </div>
      <p className="num mt-1.5 text-[22px] font-medium leading-none text-bone">{value}</p>
      {hint && <p className="mt-1.5 text-[11px] leading-snug text-faint">{hint}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Data visualisation                                                */
/* ---------------------------------------------------------------- */

export function Meter({
  value,
  color = "#f2a33c",
  height = 4,
  track = "#262219",
}: {
  value: number;
  color?: string;
  height?: number;
  track?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      className="w-full overflow-hidden rounded-full"
      style={{ height, background: track }}
      role="presentation"
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

/** Two-sided comparison bar: corpus share vs reader interest. */
export function CompareBar({
  share,
  interest,
  color,
}: {
  share: number;
  interest: number;
  color: string;
}) {
  return (
    <div className="flex h-4 w-full items-center gap-[3px]">
      <div className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-ink-750">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700"
          style={{ width: `${Math.min(100, share * 100 * 2.4)}%`, background: "#3d372e" }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700"
          style={{ width: `${Math.min(100, interest * 100)}%`, background: color, opacity: 0.9 }}
        />
      </div>
    </div>
  );
}

export function Chip({
  children,
  color,
  tone = "outline",
  className = "",
}: {
  children: ReactNode;
  color?: string;
  tone?: "outline" | "solid" | "ghost";
  className?: string;
}) {
  const style =
    tone === "solid" && color
      ? { background: color, color: "#12100d", borderColor: color }
      : color
        ? { borderColor: `${color}44`, color, background: `${color}12` }
        : undefined;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-line px-2 py-[3px] text-[10.5px] font-medium tracking-wide whitespace-nowrap ${className}`}
      style={style}
    >
      {children}
    </span>
  );
}

export function TopicDot({ color, size = 7 }: { color: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, background: color, boxShadow: `0 0 8px ${color}66` }}
    />
  );
}

/** The explainable score breakdown for one recommendation. */
export function ScoreBreakdown({
  breakdown,
  score,
}: {
  breakdown: { interest: number; keyword: number; freshness: number; quality: number; diversity: number };
  score: number;
}) {
  const rows: { key: string; label: string; value: number; color: string }[] = [
    { key: "interest", label: "Topic interest", value: breakdown.interest, color: "#f2a33c" },
    { key: "keyword", label: "Keyword match", value: breakdown.keyword, color: "#5fd3c4" },
    { key: "fresh", label: "Freshness", value: breakdown.freshness, color: "#c6d94f" },
    { key: "quality", label: "Source quality", value: breakdown.quality, color: "#8fb8ff" },
    { key: "diversity", label: "Novelty (MMR)", value: breakdown.diversity, color: "#d98cb3" },
  ];
  return (
    <div className="grid gap-1.5">
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[104px_1fr_34px] items-center gap-2">
          <span className="truncate text-[10.5px] text-faint">{row.label}</span>
          <Meter value={row.value} color={row.color} height={3} />
          <span className="num text-right text-[10.5px] text-muted">{row.value.toFixed(2)}</span>
        </div>
      ))}
      <div className="mt-0.5 flex items-center justify-between border-t border-line-soft pt-1.5">
        <span className="label-xs">final score</span>
        <span className="num text-[12px] font-medium text-bone">{score.toFixed(3)}</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Controls                                                          */
/* ---------------------------------------------------------------- */

export function Button({
  children,
  onClick,
  variant = "ghost",
  disabled,
  active,
  title,
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  active?: boolean;
  title?: string;
  className?: string;
  type?: "button" | "submit";
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45";
  const styles =
    variant === "primary"
      ? "border-ember/60 bg-ember text-ink-950 hover:bg-[#ffb754] active:scale-[0.98]"
      : variant === "danger"
        ? "border-coral/40 bg-coral/10 text-coral hover:bg-coral/20"
        : active
          ? "border-ember/50 bg-ember/12 text-ember"
          : "border-line bg-ink-850 text-muted hover:border-[#4a4238] hover:text-bone";
  return (
    <button type={type} title={title} onClick={onClick} disabled={disabled} className={`${base} ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Slider({
  value,
  onChange,
  color = "#f2a33c",
  disabled,
}: {
  value: number;
  onChange: (next: number) => void;
  color?: string;
  disabled?: boolean;
}) {
  return (
    <div className="relative flex h-4 items-center">
      <div className="pointer-events-none absolute inset-x-0 h-[3px] overflow-hidden rounded-full bg-ink-700">
        <div
          className="h-full rounded-full transition-[width] duration-150"
          style={{ width: `${value * 100}%`, background: color }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="relative w-full cursor-pointer appearance-none bg-transparent disabled:cursor-not-allowed"
        style={{ ["--tw-ring-color" as string]: color }}
      />
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (next: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={`relative h-[18px] w-[32px] rounded-full border transition-colors duration-200 ${
        on ? "border-ember/60 bg-ember/25" : "border-line bg-ink-800"
      }`}
      aria-pressed={on}
      aria-label={on ? "disable source" : "enable source"}
    >
      <span
        className={`absolute top-[2px] h-[12px] w-[12px] rounded-full transition-all duration-200 ${
          on ? "left-[16px] bg-ember" : "left-[2px] bg-faint"
        }`}
      />
    </button>
  );
}

/* ---------------------------------------------------------------- */
/* Helpers                                                           */
/* ---------------------------------------------------------------- */

export function timeAgo(iso: string | null): string {
  if (!iso) return "unknown date";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 8) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-md bg-ink-800 ${className}`}>
      <div className="animate-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#322d26] to-transparent" />
    </div>
  );
}

export function EmptyState({ title, body, icon }: { title: string; body: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      {icon && <span className="text-faint">{icon}</span>}
      <div>
        <p className="font-display text-[15px] font-semibold text-bone">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-muted">{body}</p>
      </div>
    </div>
  );
}
