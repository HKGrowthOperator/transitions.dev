import { getStore } from "@/lib/db";
import { SuppressionForm } from "@/components/suppression/SuppressionForm";

export const dynamic = "force-dynamic";

const SCOPE_LABEL = { contact: "Kontakt", company: "Unternehmen", domain: "Domain" } as const;

export default async function SuppressionPage() {
  const entries = await getStore().listSuppression();

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Suppression</h1>
          <p className="page-sub">
            Global Suppression Engine: Ein Opt-out gilt kanalübergreifend (LinkedIn,
            Instagram, E-Mail, Telefon) und für alle Mitarbeiter und Sequenzen. Es gibt
            bewusst keinen Override.
          </p>
        </div>
      </div>

      <div className="stack">
        <div className="note">
          Schreibt jemand <b>„keine weiteren Nachrichten an @unternehmen.de“</b>, wird die
          Domain hier als <span className="mono">DO_NOT_CONTACT</span> gesperrt — danach kann
          keine Recherche, kein Entwurf und keine Sequenz diese Domain wieder anfassen.
        </div>

        <SuppressionForm />

        <div className="card" style={{ padding: 0 }}>
          <table className="data">
            <thead>
              <tr>
                <th>Typ</th>
                <th>Wert</th>
                <th>Grund</th>
                <th>Seit</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td><span className="pill">{SCOPE_LABEL[e.scope]}</span></td>
                  <td className="mono">{e.value}</td>
                  <td className="muted">{e.reason}</td>
                  <td className="muted">{new Date(e.createdAt).toLocaleDateString("de-DE")}</td>
                  <td><span className="pill bad">DO_NOT_CONTACT</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {entries.length === 0 ? <div className="empty">Keine Einträge.</div> : null}
        </div>
      </div>
    </>
  );
}
