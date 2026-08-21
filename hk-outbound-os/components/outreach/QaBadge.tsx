import { runMessageQa } from "@/lib/qa/message-qa";

/**
 * Message-QA-Anzeige für einen Entwurf. Läuft serverseitig (pure function) —
 * jede Nachricht wird VOR dem Human Approval geprüft.
 */
export function QaBadge({ message }: { message: string }) {
  const qa = runMessageQa(message);
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span className={`pill ${qa.verdict === "pass" ? "good" : "bad"}`}>
          QA {qa.quality}/100 {qa.verdict === "pass" ? "· PASS" : "· REJECTED"}
        </span>
        <span className={`pill ${qa.creepyScore > 35 ? "bad" : qa.creepyScore > 20 ? "warn" : ""}`}>
          Creepy {qa.creepyScore}
        </span>
        <span className="faint mono" style={{ fontSize: 11 }}>
          FACT {qa.factuality} · REL {qa.relevance} · PERS {qa.personalization} · CLAR {qa.clarity} · CTA {qa.cta}
        </span>
      </div>
      {qa.findings.length > 0 ? (
        <ul className="xray-reasons" style={{ marginTop: 6 }}>
          {qa.findings.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
