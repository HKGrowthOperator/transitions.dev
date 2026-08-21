"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ResearchForm() {
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      const data = (await res.json()) as { companyId?: string; error?: string };
      if (!res.ok || !data.companyId) {
        setError(data.error ?? "Recherche fehlgeschlagen");
        return;
      }
      router.push(`/accounts/${data.companyId}`);
    } catch {
      setError("Netzwerkfehler — bitte erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <div className="card-title">Neue Recherche starten</div>
      <div className="form-row">
        <label className="field">
          Firmen-Domain
          <input
            type="text"
            placeholder="mueller-maschinenbau.de"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            disabled={busy}
            required
          />
        </label>
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? "Recherchiere…" : "Recherchieren"}
        </button>
      </div>
      {error ? (
        <p style={{ color: "var(--bad)", marginTop: 10, fontSize: 13 }}>{error}</p>
      ) : null}
    </form>
  );
}
