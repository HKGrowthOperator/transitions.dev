"use client";

import { useState } from "react";

/**
 * „Correct our AI“ — der Antwortmechanismus der X-Ray-Seite.
 *
 * Wir fragen nicht nach einem Termin. Wir sagen: Wir vermuten, dass wir an
 * 1–2 Stellen danebenliegen — welche Annahme ist bei Ihnen am ehesten falsch?
 * Jede Antwort (auch „trifft alles nicht zu“) erzeugt intern einen Sales Task:
 * ab jetzt existiert Kommunikation.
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

  async function answer(choice: string, label: string) {
    setBusy(true);
    try {
      await fetch(`/api/xray/${domain}/feedback`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ choice }),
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
    <div className="correct-grid">
      {options.map((o) => (
        <button
          key={o.catalogId}
          className="correct-btn"
          disabled={busy}
          onClick={() => answer(o.catalogId, o.label)}
        >
          {o.label} stimmt so ungefähr
        </button>
      ))}
      <button className="correct-btn" disabled={busy} onClick={() => answer("none", "Trifft alles nicht zu")}>
        Trifft alles nicht zu
      </button>
    </div>
  );
}
