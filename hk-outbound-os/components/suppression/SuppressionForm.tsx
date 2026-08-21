"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SuppressionScope } from "@/lib/types";

export function SuppressionForm() {
  const router = useRouter();
  const [scope, setScope] = useState<SuppressionScope>("domain");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("explicit opt-out");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/suppression", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scope, value, reason }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Eintrag fehlgeschlagen");
      return;
    }
    setValue("");
    startTransition(() => router.refresh());
  }

  return (
    <form onSubmit={submit} className="card">
      <div className="card-title">Block hinzufügen</div>
      <div className="form-row">
        <label className="field">
          Block Type
          <select value={scope} onChange={(e) => setScope(e.target.value as SuppressionScope)}>
            <option value="contact">Contact (Kontakt-ID)</option>
            <option value="company">Company (Account-ID)</option>
            <option value="domain">Domain</option>
          </select>
        </label>
        <label className="field">
          Wert
          <input
            type="text"
            placeholder={scope === "domain" ? "unternehmen.de" : "ID"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
          />
        </label>
        <label className="field">
          Grund
          <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <button className="btn primary" type="submit" disabled={pending}>
          Sperren
        </button>
      </div>
      {error ? <p style={{ color: "var(--bad)", marginTop: 10, fontSize: 13 }}>{error}</p> : null}
    </form>
  );
}
