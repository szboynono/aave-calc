"use client";

import { useEffect, useMemo, useState } from "react";
import { Divider } from "./components/Divider";
import { Field } from "./components/Field";
import { Stat } from "./components/Stat";

/**
 * Aave HF Pocket Calc — Next.js React (TypeScript)
 * -------------------------------------------------
 * Drop this file into: `app/page.tsx` (Next.js 13+ with the app router)
 * Ensure Tailwind is enabled.
 *
 * What it does
 * - Inputs: Collateral(USD), Debt(USD), Current HF
 * - Outputs: Inferred LT, Repay needed for a Target HF, HF after an x% price drop
 * - Presets: Quick-target buttons (1.8 / 1.9 / 2.0), Quick-drop buttons (5%..30%)
 * - Persists last inputs to localStorage
 * - All offline, no wallet connections
 */

// ---------- Helpers ----------
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const toNumber = (v: string | number) => (typeof v === "number" ? v : parseFloat(v || "")) || 0;
const fmtMoney = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

function inferLT(collateral: number, debt: number, hfNow: number) {
  // HF = (collateral * LT) / debt
  if (collateral <= 0 || debt <= 0 || hfNow <= 0) return 0;
  return (hfNow * debt) / collateral; // 0..1
}

function maxDebtAt(collateral: number, lt: number, targetHF: number) {
  // MaxDebt = collateral * LT / targetHF
  if (collateral <= 0 || lt <= 0 || targetHF <= 0) return 0;
  return (collateral * lt) / targetHF;
}

function repayNeeded(currentDebt: number, maxDebt: number) {
  return Math.max(0, currentDebt - maxDebt);
}

function hfAfterDrop(hfNow: number, dropPct: number) {
  // Approx: HF scales linearly with collateral value under constant debt & LT
  return hfNow * (1 - dropPct / 100);
}

// ---------- Component ----------
export default function Page() {
  const [collateral, setCollateral] = useState<number>(507_790);
  const [debt, setDebt] = useState<number>(228_020);
  const [hfNow, setHfNow] = useState<number>(1.79);
  const [targetHF, setTargetHF] = useState<number>(1.9);
  const [dropPct, setDropPct] = useState<number>(10);

  // Persist/load state
  useEffect(() => {
    try {
      const raw = localStorage.getItem("hf-pocket-calc-v1");
      if (raw) {
        const s = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (typeof s.collateral === "number") setCollateral(s.collateral);
        if (typeof s.debt === "number") setDebt(s.debt);
        if (typeof s.hfNow === "number") setHfNow(s.hfNow);
        if (typeof s.targetHF === "number") setTargetHF(s.targetHF);
        if (typeof s.dropPct === "number") setDropPct(s.dropPct);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "hf-pocket-calc-v1",
        JSON.stringify({ collateral, debt, hfNow, targetHF, dropPct })
      );
    } catch {}
  }, [collateral, debt, hfNow, targetHF, dropPct]);

  const lt = useMemo(() => inferLT(collateral, debt, hfNow), [collateral, debt, hfNow]);
  const maxDebt = useMemo(() => maxDebtAt(collateral, lt, targetHF), [collateral, lt, targetHF]);
  const repay = useMemo(() => repayNeeded(debt, maxDebt), [debt, maxDebt]);
  const hfAfter = useMemo(() => hfAfterDrop(hfNow, dropPct), [hfNow, dropPct]);

  const riskBadge = (hf: number) => {
    if (hf < 1.5) return "🔴 High risk: repay part of the debt now";
    if (hf < 1.6) return "🟠 Elevated risk: move faster to delever";
    if (hf < 1.8) return "🟡 Caution: keep an eye on the safety margin";
    return "🟢 Comfortable zone";
  };

  const quickTargets = [1.8, 1.9, 2.0];
  const quickDrops = [5, 10, 15, 20, 25, 30];

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-100">
            Aave HF Pocket Calc
          </h1>
          <p className="text-slate-400">
            30-second manual health check: enter collateral / debt / current HF to instantly see the blended LT, repayment for a target HF, and HF after a price drop.
          </p>
        </header>

        {/* Inputs */}
        <section className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field
              label="Collateral (USD)"
              value={collateral}
              onChange={(v) => setCollateral(clamp(toNumber(v), 0, 10_000_000_000))}
            />
            <Field
              label="Debt (USD)"
              value={debt}
              onChange={(v) => setDebt(clamp(toNumber(v), 0, 10_000_000_000))}
            />
            <Field
              label="HF Now"
              value={hfNow}
              step={0.01}
              onChange={(v) => setHfNow(clamp(toNumber(v), 0.01, 20))}
            />
          </div>

          <div className="rounded-xl bg-slate-950/60 p-4 md:p-5">
            <div className="flex flex-wrap items-center gap-3 text-slate-200">
              <Stat label="Weighted LT" value={`${(lt * 100 || 0).toFixed(2)}%`} />
              <Divider />
              <Stat
                label="Utilization"
                value={`${(((debt || 0) / ((collateral || 1) * (lt || 1))) * 100).toFixed(1)}%`}
              />
              <Divider />
              <Stat label="Current HF" value={hfNow.toFixed(2)} tone={hfNow >= 1.8 ? "ok" : hfNow >= 1.6 ? "warn" : "bad"} />
              <span className="text-sm text-slate-400">{riskBadge(hfNow)}</span>
            </div>
          </div>
        </section>

        {/* Target HF */}
        <section className="mt-6 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Target HF → Repay Amount</h2>
            <div className="flex flex-wrap gap-2">
              {quickTargets.map((t) => (
                <button
                  key={t}
                  className={`rounded-2xl border px-3 py-1.5 text-sm transition-colors ${
                    Math.abs(targetHF - t) < 1e-9
                      ? "border-slate-100 bg-slate-100 text-slate-900"
                      : "border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                  }`}
                  onClick={() => setTargetHF(t)}
                >
                  {t.toFixed(2)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] items-start gap-4">
            <Field
              label="Target HF"
              value={targetHF}
              step={0.01}
              onChange={(v) => setTargetHF(clamp(toNumber(v), 0.1, 20))}
            />
            <div className="rounded-xl bg-slate-950/60 p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-3 text-slate-200">
                <Stat label="Max Allowed Debt" value={`$${fmtMoney(maxDebt)}`} />
                <Divider />
                <Stat label="Repay Required" value={`$${fmtMoney(repay)}`} tone={repay > 0 ? "warn" : "ok"} />
              </div>
            </div>
          </div>
        </section>

        {/* Drop Simulation */}
        <section className="mt-6 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Price Drop Simulation → New HF</h2>
            <div className="flex flex-wrap gap-2">
              {quickDrops.map((d) => (
                <button
                  key={d}
                  className={`rounded-2xl border px-3 py-1.5 text-sm transition-colors ${
                    dropPct === d
                      ? "border-slate-100 bg-slate-100 text-slate-900"
                      : "border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
                  }`}
                  onClick={() => setDropPct(d)}
                >
                  -{d}%
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] items-start gap-4">
            <Field
              label="Price Drop %"
              value={dropPct}
              onChange={(v) => setDropPct(clamp(toNumber(v), 0, 100))}
            />
            <div className="rounded-xl bg-slate-950/60 p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-3 text-slate-200">
                <Stat label="HF After Drop" value={hfAfter.toFixed(2)} tone={hfAfter >= 1.8 ? "ok" : hfAfter >= 1.6 ? "warn" : "bad"} />
                <span className="text-sm text-slate-400">{riskBadge(hfAfter)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tips */}
        <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:p-6 shadow-sm">
          <h3 className="mb-2 text-base font-semibold">Tips</h3>
          <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1">
            <li>This tool uses a linear approximation: with debt and the Aave portfolio LT unchanged, HF moves proportionally with collateral value.</li>
            <li>Large single-asset swings or collateral weighting changes can shift the real liquidation point; in turbulence rely on the live dashboard.</li>
            <li>Suggested guardrails: HF &lt; 1.60 → make a quick partial repayment; HF &lt; 1.50 → de-risk aggressively.</li>
          </ul>
        </section>

        <footer className="mt-10 pb-6 text-center text-xs text-slate-500">
          Built for offline sanity checks • No wallet access • Keep calm and manage HF
        </footer>
      </div>
    </main>
  );
}
