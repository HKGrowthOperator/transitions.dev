export const dynamic = "force-dynamic";

export default function AnalyticsPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Analytics <span className="pill" style={{ verticalAlign: "middle" }}>V3</span></h1>
          <p className="page-sub">
            Outbound Analytics und die Learning Engine (V4) bauen auf den Touch- und
            Reply-Daten auf, die V2 sammelt.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-title">Die Kette, die V4 lernt</div>
        <ol className="steps">
          <li><span className="muted">Welche Pain-Hypothese …</span></li>
          <li><span className="muted">… bei welchem Entscheider …</span></li>
          <li><span className="muted">… mit welchem Hook und Kanal …</span></li>
          <li><span className="muted">… führte zu Antwort, Termin, Verkauf?</span></li>
        </ol>
        <p className="faint" style={{ marginTop: 12, fontSize: 13 }}>
          Deshalb speichert das Schema Pain-Referenz, Kanal und Draft-Status an jeder
          Nachricht — die Datenbasis entsteht ab dem ersten Tag.
        </p>
      </section>
    </>
  );
}
