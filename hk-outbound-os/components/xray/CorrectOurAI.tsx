"use client";

import { useState } from "react";

/**
 * „Correct our AI“ — der Antwortmechanismus der X-Ray-Seite.
 *
 * Kein Termin-CTA. Der Empfänger bewertet jede Hypothese mit
 * Stimmt / Teilweise / Stimmt nicht — oder lehnt das ganze Modell ab.
 * Jede Antwort ist für uns Discovery und erzeugt intern Memory + Sales Task.
 */
export function CorrectOurAI({
  domain,
  options,
}: {
  domain: string;
  options: { catalogId: string; label: string }[];
}) {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function answer(choice: string, verdict: string, label: string) {
    setBusy(true);
    try {
      await fetch(`/api/xray/${domain}/feedback`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ choice, verdict }),
      });
      setSubmitted(label);
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="note" style={{ marginTop: 14 }}>
        <b>Danke!</b> Ihre Einschätzung („{submitted}“) ist angekommen — wir melden uns
        persönlich mit der korrigierten Skizze zurück. Kein Newsletter, keine Sequenz.
      </div>
    );
  }

  return (
    <div style={{ marginTop: 14 }}>
      {options.map((o) => (
        <div
          key={o.catalogId}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "10px 0",
            borderBottom: "1px solid var(--border)",
            flexWrap: "wrap",
          }}
        >
          <strong style={{ fontSize: 13 }}>{o.label}</strong>
          <span style={{ display: "flex", gap: 8 }}>
            <button className="correct-btn" disabled={busy} onClick={() => answer(o.catalogId, "confirmed", `${o.label}: stimmt`)}>
              Stimmt
            </button>
            <button className="correct-btn" disabled={busy} onClick={() => answer(o.catalogId, "partial", `${o.label}: teilweise`)}>
              Teilweise
            </button>
            <button className="correct-btn" disabled={busy} onClick={() => answer(o.catalogId, "rejected", `${o.label}: stimmt nicht`)}>
              Stimmt nicht
            </button>
          </span>
        </div>
      ))}
      <button
        className="correct-btn"
        style={{ marginTop: 12, width: "100%" }}
        disabled={busy}
        onClick={() => answer("none", "rejected", "Trifft alles nicht zu")}
      >
        Trifft alles nicht zu
      </button>
    </div>
  );
}
