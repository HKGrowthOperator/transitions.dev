import type { ReplyClassification, ReplyIntent } from "../types";

/**
 * Reply Intelligence (V2-Baustein, in V1 als Engine vorbereitet).
 *
 * Klassifiziert eingehende Antworten in fünf Intents und leitet die nächste
 * Aktion ab. In V2 übernimmt Claude die Klassifikation; diese heuristische
 * Variante definiert den Vertrag und dient als Fallback + Testreferenz.
 *
 *   positive       → Termin-Vorschlag
 *   question       → Antwortentwurf + Sales Task
 *   timing         → Follow-up-Task zum genannten Zeitpunkt
 *   not_interested → Sequence Stop
 *   unsubscribe    → Global Suppression (kanalübergreifend, ohne Override)
 */

const RULES: { intent: ReplyIntent; patterns: RegExp[] }[] = [
  {
    intent: "unsubscribe",
    patterns: [/keine weiteren nachrichten/i, /nicht mehr kontaktieren/i, /abmelden/i, /unsubscribe/i, /löschen sie meine daten/i],
  },
  {
    intent: "not_interested",
    patterns: [/kein bedarf/i, /kein interesse/i, /nicht interessiert/i, /passt (aktuell |derzeit )?nicht/i],
  },
  {
    intent: "timing",
    patterns: [/melden sie sich (im|in|nach|ab)/i, /im (januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)/i, /nächstes? (jahr|quartal)/i, /in \d+ (wochen|monaten)/i],
  },
  {
    intent: "question",
    patterns: [/\?/, /wie funktioniert/i, /was kostet/i, /erp/i, /schnittstelle/i, /datenschutz/i],
  },
  {
    intent: "positive",
    patterns: [/zeigen/i, /termin/i, /interessant/i, /gerne mehr/i, /demo/i, /rufen sie .*an/i],
  },
];

const NEXT_ACTIONS: Record<ReplyIntent, string> = {
  positive: "Termin-Vorschlag senden (2–3 Slots)",
  question: "Antwortentwurf erstellen + Sales Task anlegen",
  timing: "Sequence pausieren, Follow-up-Task zum genannten Zeitpunkt",
  not_interested: "Sequence stoppen, Account auf Beobachtung",
  unsubscribe: "GLOBAL SUPPRESSION: Kontakt/Domain sperren — kanalübergreifend, dauerhaft",
};

export function classifyReply(text: string): ReplyClassification {
  // Reihenfolge der RULES ist die Priorität: Ein Opt-out schlägt alles,
  // "kein Bedarf" schlägt eine höfliche Frage im selben Satz, usw.
  for (const rule of RULES) {
    const matched = rule.patterns.some((p) => p.test(text));
    if (matched) {
      return {
        intent: rule.intent,
        confidence: rule.intent === "unsubscribe" || rule.intent === "not_interested" ? 90 : 70,
        nextAction: NEXT_ACTIONS[rule.intent],
        followUpAt: null,
      };
    }
  }
  return {
    intent: "question",
    confidence: 30,
    nextAction: "Unklar — manuell prüfen (Sales Task)",
    followUpAt: null,
  };
}
