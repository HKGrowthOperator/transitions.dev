import { classifyReply } from "@/lib/reply-engine/classify";

export const dynamic = "force-dynamic";

const EXAMPLES = [
  "Können Sie mir das einmal zeigen?",
  "Wie funktioniert das mit unserem ERP?",
  "Melden Sie sich im Oktober noch einmal.",
  "Aktuell kein Bedarf, danke.",
  "Bitte keine weiteren Nachrichten an unsere Adressen.",
];

const INTENT_META: Record<string, { label: string; cls: string }> = {
  positive: { label: "POSITIVE", cls: "good" },
  question: { label: "QUESTION", cls: "info" },
  timing: { label: "TIMING", cls: "warn" },
  not_interested: { label: "NOT INTERESTED", cls: "" },
  unsubscribe: { label: "UNSUBSCRIBE", cls: "bad" },
};

export default function InboxPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Inbox <span className="pill" style={{ verticalAlign: "middle" }}>V2</span></h1>
          <p className="page-sub">
            Reply Intelligence kommt in V2: eingehende Antworten werden klassifiziert und in
            Aktionen übersetzt. Die Engine dafür existiert bereits — hier ihre Vorschau auf
            Beispielantworten.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-title">Reply-Klassifikation (lib/reply-engine/classify.ts)</div>
        <table className="data">
          <thead>
            <tr>
              <th>Antwort</th>
              <th>Intent</th>
              <th>Nächste Aktion</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLES.map((text) => {
              const c = classifyReply(text);
              const meta = INTENT_META[c.intent];
              return (
                <tr key={text}>
                  <td className="muted">„{text}“</td>
                  <td><span className={`pill ${meta.cls}`}>{meta.label}</span></td>
                  <td className="muted">{c.nextAction}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}
