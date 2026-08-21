import { getStore } from "@/lib/db";
import { painById } from "@/lib/pain-engine/catalog";
import { triggerById } from "@/lib/triggers/catalog";
import { MIN_SAMPLE, playScore, playVerdict, VERDICT_META } from "@/lib/plays/score";

export const dynamic = "force-dynamic";

const FUNNEL_KPIS: { kpi: string; meaning: string }[] = [
  { kpi: "Research → Qualified", meaning: "Sind unsere Targets gut?" },
  { kpi: "Qualified → Contacted", meaning: "Haben wir einen echten Anlass (Why-now)?" },
  { kpi: "Open/View Rate", meaning: "Wird Outreach wahrgenommen?" },
  { kpi: "Reply Rate", meaning: "Reagieren Menschen?" },
  { kpi: "Positive Reply Rate", meaning: "Sind die Antworten relevant?" },
  { kpi: "Audit Interaction Rate", meaning: "Öffnen/benutzen sie das X-Ray?" },
  { kpi: "Reply → Meeting", meaning: "Funktioniert die CTA-Leiter?" },
  { kpi: "Meeting → Opportunity", meaning: "Stimmt der Pain wirklich?" },
  { kpi: "Opportunity → Close", meaning: "Verkaufen wir das Produkt?" },
];

export default async function PlaysPage() {
  const plays = await getStore().listPlays();
  const scored = plays
    .map((p) => ({ play: p, score: playScore(p), verdict: playVerdict(p) }))
    .sort((a, b) => b.score - a.score);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Plays</h1>
          <p className="page-sub">
            Das Learning-System: Ein Play ist die Kombination Trigger + Pain + CTA + Kanal.
            Gute Plays werden verstärkt, schlechte fliegen automatisch aus der Empfehlung.
            (Zähler sind aktuell Seed-Daten; V2 schreibt sie aus Touches und Replies fort.)
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-title">Play-Ranking</div>
        {scored.map(({ play, score, verdict }) => {
          const meta = VERDICT_META[verdict];
          return (
            <div className="draft" key={play.id}>
              <div className="draft-head">
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {play.industry ? <span className="pill">{play.industry}</span> : null}
                  <span className="pill info">{play.triggerId ? triggerById(play.triggerId).label : "Ohne Trigger"}</span>
                  {play.persona ? <span className="pill">{play.persona === "ceo" ? "GF" : play.persona === "operations" ? "Operations" : play.persona === "commercial" ? "Kaufmännisch" : play.persona}</span> : null}
                  <span className="pill">{play.painId ? painById(play.painId).label : "Ohne Pain-Bezug"}</span>
                  <span className="pill">{play.channel === "linkedin" ? "LinkedIn" : play.channel === "email" ? "E-Mail" : play.channel === "phone" ? "Telefon" : play.channel}</span>
                </div>
                <span className={`pill ${meta.cls}`}>{meta.label}</span>
              </div>
              <div className="draft-meta">
                {play.angle ? <div><b>Angle</b> {play.angle}</div> : null}
                {play.proof ? <div><b>Proof</b> <span className="mono">{play.proof}</span></div> : null}
                <div><b>CTA</b> {play.cta}</div>
              </div>
              <div className="xray-bar">
                <div className="meter"><span style={{ width: `${score}%` }} /></div>
                <span className="pct" style={{ color: "var(--accent)" }}>PLAY SCORE {score}</span>
              </div>
              <div className="muted mono" style={{ fontSize: 12, marginTop: 10 }}>
                {play.contacts} Kontakte → {play.replies} Antworten → {play.meetings} Termine → {play.qualifiedOpps} Qualified → {play.proposals} Proposals → {play.won} Won
                {play.contacts < MIN_SAMPLE ? ` · Stichprobe < ${MIN_SAMPLE}: noch keine Bewertung` : ""}
              </div>
              <div style={{ display: "flex", gap: 16, marginTop: 8, flexWrap: "wrap" }}>
                <span className="mono" style={{ color: play.revenue > 0 ? "var(--good)" : "var(--ink-faint)", fontSize: 13 }}>
                  Revenue {play.revenue.toLocaleString("de-DE")} €
                </span>
                <span className="faint mono" style={{ fontSize: 12 }}>
                  {play.contacts > 0 ? `${Math.round(play.revenue / play.contacts).toLocaleString("de-DE")} €/Account` : "—"}
                </span>
                <span className="faint mono" style={{ fontSize: 12 }}>
                  Win Rate {play.qualifiedOpps > 0 ? `${Math.round((play.won / play.qualifiedOpps) * 1000) / 10} %` : "—"}
                </span>
              </div>
            </div>
          );
        })}
        {scored.length === 0 ? <div className="empty">Noch keine Plays erfasst.</div> : null}
      </section>

      <section className="card">
        <div className="card-title">Was gemessen wird — nicht nur Reply Rate</div>
        <table className="data">
          <thead>
            <tr><th>Kennzahl</th><th>Bedeutung</th></tr>
          </thead>
          <tbody>
            {FUNNEL_KPIS.map((k) => (
              <tr key={k.kpi}>
                <td className="mono" style={{ whiteSpace: "nowrap" }}>{k.kpi}</td>
                <td className="muted">{k.meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 12, fontSize: 12 }}>
          Score-Formel (bewusst erklärbar): 35 % Reply Rate (Ziel 20 %) + 30 % Positive Rate
          (Ziel 10 %) + 35 % Meeting Rate (Ziel 5 %), normiert auf 100. Unter {MIN_SAMPLE} Kontakten
          wird nicht bewertet, nur beobachtet. Wichtig: Nie auf Reply Rate allein optimieren —
          ein Play mit weniger Antworten kann die dreifache Abschlusswahrscheinlichkeit haben.
          Deshalb läuft der Funnel hier bis Revenue.
        </p>
      </section>
    </>
  );
}
