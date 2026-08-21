import { notFound } from "next/navigation";
import { getStore } from "@/lib/db";
import { normalizeDomain } from "@/lib/compliance/suppression";
import { toXrayLeaks } from "@/lib/xray/leaks";
import { CorrectOurAI } from "@/components/xray/CorrectOurAI";
import { LeakCalculator } from "@/components/xray/LeakCalculator";

export const dynamic = "force-dynamic";

/**
 * HK Process X-Ray — die öffentliche Analyse-Seite.
 *
 * Das ist der Link, den der Geschäftsführer bekommt (statt einer Cold Mail):
 * eine Mini-Analyse seines Betriebs auf Basis öffentlicher Informationen —
 * mit sichtbaren Hypothesen, Confidence und der Einladung, uns zu korrigieren.
 */
export default async function XrayPage(ctx: { params: Promise<{ domain: string }> }) {
  const { domain: raw } = await ctx.params;
  const domain = normalizeDomain(decodeURIComponent(raw));
  const bundle = await getStore().getAccountBundleByDomain(domain);
  if (!bundle) notFound();

  const { company, pains } = bundle;
  const leaks = toXrayLeaks(pains);

  const facts: string[] = [
    company.employeeEstimate ? `${Math.max(5, company.employeeEstimate - 8)}–${company.employeeEstimate + 8} Mitarbeiter` : null,
    company.summary.split(",")[0],
    company.businessModel === "project" ? "individuelle Projekte" : null,
    ...company.locations.map((l) => `Standort ${l}`),
  ].filter((f): f is string => Boolean(f));

  return (
    <>
      <h1 className="xray-title">{company.name.toUpperCase()}</h1>
      <div className="xray-subtitle">Process X-Ray</div>

      <div className="xray-facts">
        {facts.map((f) => (
          <span className="pill" key={f}>{f}</span>
        ))}
      </div>

      <hr className="xray-divider" />

      <h2 style={{ fontSize: 15, letterSpacing: "0.14em", color: "var(--ink-faint)", textTransform: "uppercase" }}>
        {leaks.length} mögliche Prozesslecks
      </h2>

      {leaks.map((leak) => (
        <div className="xray-leak" key={leak.rank}>
          <div className="xray-leak-ordinal">{String(leak.rank).padStart(2, "0")}</div>
          <div className="xray-leak-stage">{leak.stage}</div>
          <div className="xray-bar">
            <div className="meter conf"><span style={{ width: `${leak.confidence}%` }} /></div>
            <span className="pct">{leak.confidence}%</span>
          </div>
          <p style={{ marginTop: 12 }}>
            <span className="faint">Möglicher Engpass:</span>
            <br />
            {leak.bottleneck}
          </p>
          {leak.reasons.length > 0 ? (
            <ul className="xray-reasons">
              <span className="faint">Warum wir das vermuten:</span>
              {leak.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}

      <div className="xray-disclaimer">
        Das sind <b style={{ color: "var(--ink)" }}>Hypothesen auf Basis öffentlich verfügbarer
        Informationen</b> — keine Behauptungen über Ihre internen Abläufe. Genau deshalb die
        Bitte unten: Sagen Sie uns, wo wir danebenliegen.
      </div>

      <hr className="xray-divider" />

      {/* „Wir bauen Ihren Prozess schon einmal“ */}
      <h2 style={{ fontSize: 15, letterSpacing: "0.14em", color: "var(--ink-faint)", textTransform: "uppercase" }}>
        So könnte Ihr Ablauf aussehen
      </h2>
      <div className="flow">
        <span className="flow-step">Anfrage</span>
        <span className="flow-arrow">↓</span>
        <span className="flow-step">System erkennt Auftrag</span>
        <span className="flow-arrow">↓</span>
        <span className="flow-step">Daten automatisch strukturiert</span>
        <span className="flow-arrow">↓</span>
        <div className="order-card">
          <div className="head">
            <span>AUFTRAG #10291</span>
            <span>{company.name.split(" ")[0]}</span>
          </div>
          <div className="row"><span>Status</span><b>In Produktion</b></div>
          <div className="row"><span>Soll</span><b>18.400 €</b></div>
          <div className="row"><span>Ist</span><b>14.720 €</b></div>
          <div className="row"><span>Marge</span><b>20 %</b></div>
          <div className="row"><span>Zeit</span><b>184 / 210 Std.</b></div>
        </div>
        <span className="flow-arrow">↓</span>
        <span className="flow-step">Mitarbeiter</span>
        <span className="flow-arrow">↓</span>
        <span className="flow-step">Zeiten + Kosten</span>
        <span className="flow-arrow">↓</span>
        <span className="flow-step">Gegenkalkulation</span>
        <span className="flow-arrow">↓</span>
        <span className="flow-step">Rechnung</span>
      </div>
      <p className="faint" style={{ textAlign: "center", fontSize: 12, marginTop: 10 }}>
        Beispieldaten — so sieht Stufe 1 + 2 unseres Systems mit Ihren Aufträgen aus.
      </p>

      <hr className="xray-divider" />

      {/* € Process Leak */}
      <h2 style={{ fontSize: 15, letterSpacing: "0.14em", color: "var(--ink-faint)", textTransform: "uppercase" }}>
        Geschätzter administrativer Aufwand
      </h2>
      <p className="muted" style={{ marginTop: 8 }}>
        Unsere Startannahmen — <b style={{ color: "var(--ink)" }}>korrigieren Sie die Werte einfach direkt</b>,
        die Rechnung passt sich an:
      </p>
      <LeakCalculator
        initial={{
          ordersPerMonth: Math.max(10, Math.min(60, Math.round((company.employeeEstimate ?? 25) * 1.2))),
        }}
      />

      <hr className="xray-divider" />

      {/* Correct our AI */}
      <h2 style={{ fontSize: 18, fontWeight: 800 }}>
        Wir vermuten, dass wir an 1–2 Stellen danebenliegen.
      </h2>
      <p className="muted" style={{ marginTop: 6 }}>
        Welche der drei Annahmen ist bei Ihnen am ehesten falsch — oder am ehesten richtig?
        Eine Antwort genügt; wir melden uns persönlich zurück.
      </p>
      <CorrectOurAI
        domain={company.domain}
        options={leaks.map((l) => ({ catalogId: l.catalogId, label: l.stage }))}
      />

      <p className="faint" style={{ fontSize: 12, marginTop: 28 }}>
        Diese Seite wurde individuell für {company.name} erstellt. Keine Cookies, kein
        Tracking-Pixel, keine automatische Sequenz. Wenn Sie keine weiteren Nachrichten
        möchten, genügt eine kurze Antwort — wir sperren Ihre Domain dann dauerhaft in
        unserem System.
      </p>
    </>
  );
}
