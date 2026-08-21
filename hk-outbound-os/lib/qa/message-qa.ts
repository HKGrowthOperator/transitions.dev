/**
 * Message QA Agent + Creepy Score.
 *
 * Läuft VOR jedem Human Approval. Deterministische Checks (V1) — ein
 * LLM-basierter Fact-Check gegen den Evidence Graph kommt in V2 dazu, die
 * Vertragsstruktur (Subscores + Verdict) bleibt dieselbe.
 *
 * Regeln:
 *   CREEPY SCORE > 35        → Nachricht abgelehnt
 *   QUALITY < 70             → Nachricht abgelehnt
 *   Generische KI-Floskel    → Nachricht abgelehnt
 */

export interface MessageQaResult {
  quality: number; // 0–100 gesamt
  factuality: number;
  relevance: number;
  personalization: number;
  clarity: number;
  cta: number;
  creepyScore: number; // 0–100, niedriger = besser
  verdict: "pass" | "reject";
  findings: string[];
}

export const CREEPY_REJECT_THRESHOLD = 35;
export const QUALITY_REJECT_THRESHOLD = 70;

/** Generische KI-Anschreiben-Floskeln → sofortiger Reject. */
const GENERIC_AI_PHRASES = [
  /beeindruckendes unternehmen/i,
  /ich bin auf ihr unternehmen gestoßen/i,
  /ich hoffe,? (dass )?diese nachricht/i,
  /in der heutigen (digitalen )?welt/i,
  /revolutionieren/i,
  /ich wollte mich kurz vorstellen/i,
  /wir sind ein innovatives/i,
];

/** Persönliches/Privates — hat in B2B-Outreach nichts verloren. */
const CREEPY_PATTERNS: { pattern: RegExp; weight: number; label: string }[] = [
  { pattern: /tochter|sohn|ehefrau|ehemann|familie|kinder/i, weight: 95, label: "Bezug auf Familie/Privatleben" },
  { pattern: /geburtstag|geboren|privat(adresse|nummer)?/i, weight: 90, label: "Private Details" },
  { pattern: /wohn(t|haft|ort)/i, weight: 80, label: "Wohnort-Bezug" },
  { pattern: /seit \d{1,2} jahren (geschäftsführer|dabei|im unternehmen)/i, weight: 42, label: "Unnötige Personen-Chronik" },
  { pattern: /ihr(em)? (linkedin|instagram)[- ]?(profil|account) (zeigt|verrät|sehe ich)/i, weight: 55, label: "Beobachtungs-Gefühl („ich habe Ihr Profil studiert“)" },
  { pattern: /urlaub|krankheit|hochzeit/i, weight: 85, label: "Private Ereignisse" },
];

/** Interna dürfen nur als Vermutung formuliert sein, nie als Feststellung. */
const INTERNAL_CLAIM = /(sie (nutzen|arbeiten mit|haben kein)|bei ihnen (läuft|fehlt)|ihre prozesse sind)/i;
const HEDGES = /(vermutlich|wahrscheinlich|könnte|möglicherweise|hypothese|vermuten|schätzen|typischerweise|oft|häufig|wenn\b|falls\b)/i;

export function runMessageQa(message: string): MessageQaResult {
  const findings: string[] = [];
  let factuality = 100;
  let relevance = 90;
  let personalization = 85;
  let clarity = 95;
  let cta = 60;
  let creepyScore = 5;

  // GENERIC AI CHECK
  const genericHit = GENERIC_AI_PHRASES.find((p) => p.test(message));
  if (genericHit) {
    relevance = 20;
    personalization = 20;
    findings.push("Generische KI-Floskel erkannt → reject");
  }

  // CREEPY CHECK
  for (const c of CREEPY_PATTERNS) {
    if (c.pattern.test(message)) {
      creepyScore = Math.max(creepyScore, c.weight);
      findings.push(`Creepy: ${c.label} (${c.weight}/100)`);
    }
  }

  // ASSUMPTION CHECK: Aussage über Interna ohne Hedging?
  if (INTERNAL_CLAIM.test(message) && !HEDGES.test(message)) {
    factuality = 45;
    findings.push("Hypothese als Tatsache formuliert — Interna brauchen „vermutlich/könnte“");
  }

  // LENGTH CHECK
  const words = message.trim().split(/\s+/).length;
  if (words > 160) {
    clarity = 55;
    findings.push(`Zu lang (${words} Wörter, Ziel ≤ 160)`);
  } else if (words < 15) {
    clarity = 65;
    findings.push("Sehr kurz — reicht der Kontext?");
  }

  // CTA CHECK: genau eine klare Handlung (Frage oder konkreter nächster Schritt)
  const questions = (message.match(/\?/g) ?? []).length;
  if (questions === 1) {
    cta = 90;
  } else if (questions > 1) {
    cta = 70;
    findings.push(`${questions} Fragen — eine klare Handlung ist stärker`);
  } else if (/antwort|melden|schicken|zeigen/i.test(message)) {
    cta = 75;
  } else {
    findings.push("Kein erkennbarer CTA");
  }

  const quality = Math.round(
    0.3 * factuality + 0.2 * relevance + 0.2 * personalization + 0.15 * clarity + 0.15 * cta,
  );

  const verdict: "pass" | "reject" =
    creepyScore > CREEPY_REJECT_THRESHOLD || quality < QUALITY_REJECT_THRESHOLD || Boolean(genericHit)
      ? "reject"
      : "pass";

  if (verdict === "reject" && findings.length === 0) {
    findings.push("Qualität unter Schwelle");
  }

  return { quality, factuality, relevance, personalization, clarity, cta, creepyScore, verdict, findings };
}
