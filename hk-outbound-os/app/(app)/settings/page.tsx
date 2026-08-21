import { SCORE_WEIGHTS, SCORE_ACTION_THRESHOLD } from "@/lib/types";
import { DIMENSION_LABELS } from "@/lib/scoring/icp";
import type { ScoreDimension } from "@/lib/types";

export const dynamic = "force-dynamic";

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="score-row" style={{ gridTemplateColumns: "200px 1fr auto" }}>
      <span className="label">{label}</span>
      <span className="muted" style={{ fontSize: 13 }}>{detail}</span>
      <span className={`pill ${ok ? "good" : ""}`}>{ok ? "Aktiv" : "Nicht konfiguriert"}</span>
    </div>
  );
}

export default function SettingsPage() {
  const claude = Boolean(process.env.ANTHROPIC_API_KEY);
  const supabase = Boolean(process.env.SUPABASE_URL);
  const hubspot = Boolean(process.env.HUBSPOT_ACCESS_TOKEN);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">
            Konfiguration über Umgebungsvariablen (.env). Alles Externe ist ein Adapter —
            das System funktioniert auch ohne, nur mit weniger Reichweite.
          </p>
        </div>
      </div>

      <div className="stack">
        <section className="card">
          <div className="card-title">Integrationen</div>
          <StatusRow
            label="Research Engine"
            ok={claude}
            detail={claude ? "Claude API (echte öffentliche Recherche)" : "Mock-Provider — ANTHROPIC_API_KEY setzen für echte Recherche"}
          />
          <StatusRow
            label="Datenbank"
            ok={supabase}
            detail={supabase ? "Supabase/Postgres" : "In-Memory-Store mit Seed-Daten — SUPABASE_URL setzen, Schema: database/schema.sql"}
          />
          <StatusRow
            label="HubSpot Sync"
            ok={hubspot}
            detail="V3 — Adapter-Interface liegt bereit (lib/crm/hubspot-adapter.ts)"
          />
          <StatusRow
            label="E-Mail-Provider"
            ok={false}
            detail="V2 — eigener Provider-Adapter, kein Direktversand in V1; § 7 UWG-Gate immer aktiv"
          />
        </section>

        <section className="card">
          <div className="card-title">HK Lead Score — Gewichte</div>
          {(Object.keys(SCORE_WEIGHTS) as ScoreDimension[]).map((dim) => (
            <div className="score-row" key={dim}>
              <span className="label">{DIMENSION_LABELS[dim]}</span>
              <div className="meter">
                <span style={{ width: `${(SCORE_WEIGHTS[dim] / 30) * 100}%` }} />
              </div>
              <span className="points">{SCORE_WEIGHTS[dim]}</span>
            </div>
          ))}
          <p className="faint" style={{ marginTop: 10, fontSize: 12 }}>
            Aktionsschwelle: {SCORE_ACTION_THRESHOLD} Punkte. Unterhalb macht der Vertrieb
            zunächst nichts — das spart die Zeit, für die dieses System gebaut ist.
          </p>
        </section>

        <section className="card">
          <div className="card-title">Feste Leitplanken (nicht konfigurierbar)</div>
          <ol className="steps">
            <li><span className="muted">Keine LinkedIn-/Instagram-Automatisierung: kein Scraping, keine automatischen Connects, Likes oder Nachrichten.</span></li>
            <li><span className="muted">E-Mail-Versand nur mit dokumentierter Rechtsgrundlage (§ 7 UWG) — technisch erzwungen im Gate und im DB-Constraint.</span></li>
            <li><span className="muted">Suppression ist global, kanalübergreifend und ohne Override.</span></li>
            <li><span className="muted">Vermutungen nie als Fakten: jede Hypothese trägt Evidenz, Confidence und Quelle.</span></li>
            <li><span className="muted">Jede Nachricht braucht Human Approval, bevor sie irgendeinen Kanal verlässt.</span></li>
          </ol>
        </section>
      </div>
    </>
  );
}
