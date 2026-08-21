import { notFound } from "next/navigation";
import { getStore } from "@/lib/db";
import { normalizeDomain } from "@/lib/compliance/suppression";

export const dynamic = "force-dynamic";

/**
 * „We already built it“ — personalisierte Mini-Demo für A-Leads.
 *
 * Ein Operations-Dashboard mit dem Namen des Zielunternehmens und
 * deterministischen Demo-Daten. Der Empfänger sieht sein Unternehmen bereits
 * im Produkt — statt einer Präsentation. Klar als Demo gekennzeichnet.
 */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PARTS = [
  "Werkzeugplatte XY",
  "Vorrichtung V-218",
  "Schaltschrank SR-40",
  "Baugruppe M7",
  "Sonderrahmen T2",
  "Montagelinie B",
];

export default async function DemoPage(ctx: { params: Promise<{ domain: string }> }) {
  const { domain: raw } = await ctx.params;
  const domain = normalizeDomain(decodeURIComponent(raw));
  const bundle = await getStore().getAccountBundleByDomain(domain);
  if (!bundle) notFound();

  const { company } = bundle;
  const seed = hash(domain);
  const running = 12 + (seed % 12);
  const atRisk = 2 + (seed % 3);
  const shortName = company.name.replace(/\s*GmbH.*$/i, "");

  const orders = Array.from({ length: 3 }, (_, i) => {
    const s = (seed >>> (i * 4)) >>> 0;
    const soll = 4200 + (s % 9) * 800;
    const drift = (s % 5) - 1; // -1..3
    const ist = Math.round(soll * (0.82 + (s % 4) * 0.09));
    return {
      id: 2400 + (s % 90),
      part: PARTS[(s >>> 2) % PARTS.length],
      soll,
      ist,
      progress: 55 + (s % 40),
      overTime: drift > 1 ? 8 + (s % 9) : 0,
    };
  });

  return (
    <>
      <div className="demo-banner">
        <b>Demo-Daten.</b> Dieses Dashboard zeigt keine echten Zahlen aus Ihrem Betrieb —
        es zeigt, wie Stufe 1 + 2 unseres Systems mit Ihren Aufträgen aussehen würde.
      </div>

      <div className="demo-topbar">
        <div>
          <div className="demo-logo">{shortName}</div>
          <div className="faint" style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase" }}>
            Operations · Heute
          </div>
        </div>
        <span className="pill info">Live-Ansicht (Demo)</span>
      </div>

      <div className="demo-kpis">
        <div className="card">
          <div className="kpi-value">{running}</div>
          <div className="kpi-label">laufende Aufträge</div>
        </div>
        <div className="card">
          <div className="kpi-value" style={{ color: "var(--warn)" }}>{String(atRisk).padStart(2, "0")}</div>
          <div className="kpi-label">gefährdet (Zeit/Kosten)</div>
        </div>
        <div className="card">
          <div className="kpi-value" style={{ color: "var(--good)" }}>
            {(orders.reduce((s, o) => s + (o.soll - o.ist), 0) / 1000).toFixed(1)}k €
          </div>
          <div className="kpi-label">Soll/Ist-Puffer (Top 3)</div>
        </div>
      </div>

      <div className="stack">
        {orders.map((o) => (
          <div className="order-card" key={o.id} style={{ maxWidth: "none" }}>
            <div className="head">
              <span>#{o.id}</span>
              <span>{o.part}</span>
            </div>
            <div className="row"><span>Sollkosten</span><b>{o.soll.toLocaleString("de-DE")} €</b></div>
            <div className="row"><span>Istkosten</span><b>{o.ist.toLocaleString("de-DE")} €</b></div>
            <div className="row"><span>Fortschritt</span><b>{o.progress} %</b></div>
            <div className="meter" style={{ marginTop: 8 }}>
              <span style={{ width: `${o.progress}%` }} />
            </div>
            {o.overTime > 0 ? (
              <div className="warn-line">⚠ Zeitverbrauch liegt {o.overTime} % über Kalkulation</div>
            ) : null}
          </div>
        ))}
      </div>

      <hr className="xray-divider" />

      <p className="muted">
        Ich wollte Ihnen eigentlich keine Präsentation schicken. Deshalb haben wir Ihren
        möglichen Ablauf einmal als Demo nachgebaut — von der Anfrage bis zur
        Nachkalkulation. Wenn eine der Zahlen oben eine echte Frage in Ihrem Betrieb ist,
        genügt eine kurze Antwort.
      </p>
      <p className="faint" style={{ fontSize: 12, marginTop: 16 }}>
        Individuell erstellt für {company.name}. Kein Tracking, keine automatische Sequenz.
      </p>
    </>
  );
}
