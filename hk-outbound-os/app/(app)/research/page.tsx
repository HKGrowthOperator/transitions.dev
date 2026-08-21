import { ResearchForm } from "@/components/research/ResearchForm";
import { PAIN_CATALOG } from "@/lib/pain-engine/catalog";

export const dynamic = "force-dynamic";

export default function ResearchPage() {
  const usingClaude = Boolean(process.env.ANTHROPIC_API_KEY);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Research</h1>
          <p className="page-sub">
            Domain rein → fertiger Sales Case raus: Unternehmensprofil, Signale, ICP-Score,
            Top-3-Pain-Hypothesen, Entscheider, Angle, Kanalplan und Entwürfe.
          </p>
        </div>
      </div>

      <div className="stack">
        <ResearchForm />

        {!usingClaude ? (
          <div className="note">
            <b>Mock-Modus aktiv:</b> Es ist kein ANTHROPIC_API_KEY gesetzt. Die Recherche
            liefert deterministische Demo-Daten (Quellen mit „mock:“-Präfix). Mit API-Key
            recherchiert Claude echte öffentliche Quellen — ausschließlich Website,
            Impressum, Stellenanzeigen und öffentliche Profile, kein LinkedIn-Scraping.
          </div>
        ) : (
          <div className="note">
            <b>Claude-Recherche aktiv.</b> Nur öffentliche Quellen; jede Hypothese trägt
            Evidenz, Confidence und Quelle. Kein LinkedIn-Scraping, keine Logins.
          </div>
        )}

        <section className="card">
          <div className="card-title">Pain-Katalog — wonach die Engine sucht (15 Prozessprobleme)</div>
          <table className="data">
            <tbody>
              {PAIN_CATALOG.map((p) => (
                <tr key={p.id}>
                  <td className="mono faint" style={{ width: 36 }}>
                    {String(p.ordinal).padStart(2, "0")}
                  </td>
                  <td style={{ width: 240 }}>
                    <strong>{p.label}</strong>
                    <div className="faint" style={{ fontSize: 11 }}>Stufe {p.productStage}</div>
                  </td>
                  <td className="muted">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
