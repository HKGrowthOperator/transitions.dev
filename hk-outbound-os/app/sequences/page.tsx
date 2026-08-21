export const dynamic = "force-dynamic";

export default function SequencesPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Sequences <span className="pill" style={{ verticalAlign: "middle" }}>V2</span></h1>
          <p className="page-sub">
            Keine starre Mail-1→2→3→4-Logik: Sequenzen entstehen aus dem Channel-Plan des
            Accounts (Archetyp-basiert) und respektieren Suppression und E-Mail-Gate bei
            jedem einzelnen Touch.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-title">Was V2 hier baut</div>
        <ol className="steps">
          <li><span className="muted">Sequenz aus Channel-Plan erzeugen (Tabellen `sequences` + `touches` liegen im Schema bereit).</span></li>
          <li><span className="muted">Jeder Touch prüft vor „ready“: Suppression, E-Mail-Gate, Reply-Status.</span></li>
          <li><span className="muted">Antwort → Reply Intelligence → Sequenz pausiert/stoppt automatisch.</span></li>
          <li><span className="muted">LinkedIn/Instagram-Touches bleiben immer manuelle Tasks mit Copy-Vorlage.</span></li>
        </ol>
      </section>
    </>
  );
}
