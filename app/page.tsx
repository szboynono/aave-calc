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
    if (hf < 1.5) return "🔴 高风险：建议立即部分还款";
    if (hf < 1.6) return "🟠 较高风险：准备加速减杠杆";
    if (hf < 1.8) return "🟡 注意安全边际";
    return "🟢 舒适区";
  };

  const quickTargets = [1.8, 1.9, 2.0];
  const quickDrops = [5, 10, 15, 20, 25, 30];

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Aave HF Pocket Calc
          </h1>
          <p className="text-slate-600">
            30 秒人工巡检的小工具：输入抵押 / 债务 / 当前 HF，快速得到：组合 LT、目标 HF 应还款额、价格下跌后的 HF。
          </p>
        </header>

        {/* Inputs */}
        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-sm">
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

          <div className="rounded-xl bg-slate-50 p-4 md:p-5">
            <div className="flex flex-wrap items-center gap-3 text-slate-700">
              <Stat label="组合加权 LT" value={`${(lt * 100 || 0).toFixed(2)}%`} />
              <Divider />
              <Stat
                label="借款利用率"
                value={`${(((debt || 0) / ((collateral || 1) * (lt || 1))) * 100).toFixed(1)}%`}
              />
              <Divider />
              <Stat label="当前 HF" value={hfNow.toFixed(2)} tone={hfNow >= 1.8 ? "ok" : hfNow >= 1.6 ? "warn" : "bad"} />
              <span className="text-sm text-slate-500">{riskBadge(hfNow)}</span>
            </div>
          </div>
        </section>

        {/* Target HF */}
        <section className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">目标 HF → 需要偿还</h2>
            <div className="flex flex-wrap gap-2">
              {quickTargets.map((t) => (
                <button
                  key={t}
                  className={`rounded-2xl border px-3 py-1.5 text-sm ${
                    Math.abs(targetHF - t) < 1e-9
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white hover:bg-slate-50"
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
            <div className="rounded-xl bg-slate-50 p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-3 text-slate-700">
                <Stat label="允许的最大债务" value={`$${fmtMoney(maxDebt)}`} />
                <Divider />
                <Stat label="需要立即偿还" value={`$${fmtMoney(repay)}`} tone={repay > 0 ? "warn" : "ok"} />
              </div>
            </div>
          </div>
        </section>

        {/* Drop Simulation */}
        <section className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">价格下跌模拟 → 新 HF</h2>
            <div className="flex flex-wrap gap-2">
              {quickDrops.map((d) => (
                <button
                  key={d}
                  className={`rounded-2xl border px-3 py-1.5 text-sm ${
                    dropPct === d ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white hover:bg-slate-50"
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
            <div className="rounded-xl bg-slate-50 p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-3 text-slate-700">
                <Stat label="下跌后 HF" value={hfAfter.toFixed(2)} tone={hfAfter >= 1.8 ? "ok" : hfAfter >= 1.6 ? "warn" : "bad"} />
                <span className="text-sm text-slate-500">{riskBadge(hfAfter)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tips */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-sm">
          <h3 className="mb-2 text-base font-semibold">小贴士</h3>
          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1">
            <li>本工具采用线性近似：在债务不变、Aave 组合 LT 不变时，HF 随抵押价值同比变化。</li>
            <li>单资产剧烈波动或抵押权重改变会使真实清算点与估算略有偏差，遇到剧震以实际面板为准。</li>
            <li>建议设定两道机械阈值：HF &lt; 1.60 立即小额还款；HF &lt; 1.50 立刻加大还款。</li>
          </ul>
        </section>

        <footer className="mt-10 pb-6 text-center text-xs text-slate-500">
          Built for offline sanity checks • No wallet access • Keep calm and manage HF
        </footer>
      </div>
    </main>
  );
}
