"use client";

type StatProps = {
  label: string;
  value: string;
  tone?: "neutral" | "ok" | "warn" | "bad";
};

export function Stat({ label, value, tone = "neutral" }: StatProps) {
  const toneCls =
    tone === "ok"
      ? "text-emerald-400"
      : tone === "warn"
      ? "text-amber-400"
      : tone === "bad"
      ? "text-rose-400"
      : "text-slate-200";

  return (
    <div className="flex items-baseline gap-2">
      <span className="text-xs uppercase tracking-wide text-slate-400">{label}</span>
      <span className={`text-base md:text-lg font-semibold ${toneCls}`}>{value}</span>
    </div>
  );
}
