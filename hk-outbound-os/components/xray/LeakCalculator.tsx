"use client";

import { useState } from "react";
import { DEFAULT_ASSUMPTIONS, estimateLeak, type LeakAssumptions } from "@/lib/xray/leaks";

/**
 * € Process Leak — interaktiver Business-Case-Rechner.
 * Keine Fake-Zahlen: Annahmen, Quelle, Rechenweg und Unsicherheit sind sichtbar,
 * und der Empfänger kann jeden Wert selbst korrigieren.
 */
export function LeakCalculator({ initial }: { initial?: Partial<LeakAssumptions> }) {
  const [values, setValues] = useState<LeakAssumptions>({ ...DEFAULT_ASSUMPTIONS, ...initial });
  const est = estimateLeak(values);

  const set = (key: keyof LeakAssumptions) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = Number(e.target.value);
    setValues((v) => ({ ...v, [key]: Number.isFinite(n) && n >= 0 ? n : 0 }));
  };

  return (
    <div>
      <div className="form-row" style={{ marginTop: 6 }}>
        <label className="field">
          Aufträge / Monat
          <input type="number" min={0} value={values.ordersPerMonth} onChange={set("ordersPerMonth")} />
        </label>
        <label className="field">
          Ø administrativer Aufwand (Min./Auftrag)
          <input type="number" min={0} value={values.adminMinutesPerOrder} onChange={set("adminMinutesPerOrder")} />
        </label>
        <label className="field">
          Mitarbeiterkosten (€/h)
          <input type="number" min={0} value={values.hourlyRate} onChange={set("hourlyRate")} />
        </label>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
        <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>
          {est.costLow.toLocaleString("de-DE")}–{est.costHigh.toLocaleString("de-DE")} € / Monat
        </span>
        <span className="muted">≈ {est.hoursPerMonth} Stunden monatlich für administrative Übergaben</span>
      </div>

      <div className="xray-disclaimer" style={{ marginTop: 16 }}>
        <div style={{ display: "grid", gap: 6 }}>
          {est.assumptions.map((a) => (
            <div key={a.assumption}>
              <b style={{ color: "var(--ink)" }}>ASSUMPTION</b> {a.assumption}
              <span className="faint"> · SOURCE: {a.source}</span>
            </div>
          ))}
          <div>
            <b style={{ color: "var(--ink)" }}>CALCULATION</b> <span className="mono">{est.calculation}</span>
          </div>
          <div>
            <b style={{ color: "var(--ink)" }}>CONFIDENCE</b> {est.confidenceNote}
          </div>
        </div>
      </div>
    </div>
  );
}
