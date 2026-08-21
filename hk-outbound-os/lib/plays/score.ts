import type { Play, PlayVerdict } from "../types";

/**
 * Play-Learning-System.
 *
 * Ein „Play“ ist eine konkrete Kombination:
 *   Trigger + Pain-Hypothese + CTA + Kanal
 *
 * Nach jedem Kontakt werden die Zähler fortgeschrieben (V2: automatisch aus
 * Touches und Reply-Klassifikation; V1: manuell/Seed). Der Play Score macht
 * Kombinationen vergleichbar; schlechte Plays fliegen aus der Empfehlung,
 * gute werden verstärkt. Die Formel ist deterministisch und bewusst simpel —
 * sie soll erklärbar bleiben, nicht clever wirken.
 */

/** Zielwerte: Was ein sehr gutes Play erreichen kann (normiert auf 100 %). */
const TARGETS = {
  replyRate: 0.2, // 20 % Antworten wäre exzellent
  positiveRate: 0.1, // 10 % relevante Antworten
  meetingRate: 0.05, // 5 % Termine
};

const WEIGHTS = { reply: 0.35, positive: 0.3, meeting: 0.35 };

/** Unter dieser Kontaktzahl ist ein Score statistisch wertlos. */
export const MIN_SAMPLE = 25;

export function playScore(play: Play): number {
  if (play.contacts === 0) return 0;
  const replyRate = play.replies / play.contacts;
  const positiveRate = play.positiveReplies / play.contacts;
  const meetingRate = play.meetings / play.contacts;

  const norm = (value: number, target: number) => Math.min(1, value / target);

  const score =
    WEIGHTS.reply * norm(replyRate, TARGETS.replyRate) +
    WEIGHTS.positive * norm(positiveRate, TARGETS.positiveRate) +
    WEIGHTS.meeting * norm(meetingRate, TARGETS.meetingRate);

  return Math.round(score * 100);
}

export function playVerdict(play: Play): PlayVerdict {
  if (play.contacts < MIN_SAMPLE) return "observe";
  const score = playScore(play);
  if (score >= 60) return "amplify";
  if (score < 35) return "retire";
  return "observe";
}

export const VERDICT_META: Record<PlayVerdict, { label: string; cls: string }> = {
  amplify: { label: "Verstärken", cls: "good" },
  observe: { label: "Beobachten", cls: "warn" },
  retire: { label: "Aussortiert", cls: "bad" },
};
