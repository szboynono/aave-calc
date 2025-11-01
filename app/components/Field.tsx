"use client";

type FieldProps = {
  label: string;
  value: number | string;
  onChange: (v: string) => void;
  step?: number;
};

export function Field({ label, value, onChange, step = 0.01 }: FieldProps) {
  return (
    <label className="grid gap-1">
      <span className="text-sm text-slate-600">{label}</span>
      <input
        className="rounded-2xl border border-slate-300 bg-white px-3 py-2 outline-none focus:ring-4 focus:ring-slate-200"
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
