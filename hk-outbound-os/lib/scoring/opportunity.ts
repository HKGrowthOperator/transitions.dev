import type {
  AccountScore,
  Contact,
  OpportunityScore,
  PainHypothesis,
  TriggerEvent,
} from "../types";

/**
 * Opportunity Score — vier transparente Teil-Scores statt einer magischen Zahl:
 *
 *   FIT             Passt die Firma? (ICP, Prozesskomplexität, Automatisierung)
 *   PAIN            Wie wahrscheinlich ist relevanter Prozess-Pain?
 *   TIMING          Warum jetzt? (stärkster Why-now-Trigger)
 *   CONTACTABILITY  Kommen wir sinnvoll an die richtigen Personen?
 *
 * Deterministisch aus bereits belegten Daten berechnet — kein eigener
 * LLM-Aufruf, damit die Zahl erklärbar und reproduzierbar bleibt.
 */

const WEIGHTS = { fit: 0.3, pain: 0.25, timing: 0.25, contactability: 0.2 };

function pct(points: number, max: number): number {
  return max === 0 ? 0 : Math.round((points / max) * 100);
}

export function computeOpportunity(input: {
  companyId: string;
  score: AccountScore;
  pains: PainHypothesis[];
  triggers: TriggerEvent[];
  contacts: Contact[];
}): OpportunityScore {
  const b = (dim: string) => input.score.breakdown.find((x) => x.dimension === dim);

  // FIT: ICP-Fit + Prozesskomplexität + Automatisierungspotenzial (max 75)
  const fitDims = [b("icpFit"), b("processComplexity"), b("automationPotential")];
  const fit = pct(
    fitDims.reduce((s, d) => s + (d?.points ?? 0), 0),
    fitDims.reduce((s, d) => s + (d?.max ?? 0), 0),
  );

  // PAIN: Ø Confidence der Top-Hypothesen
  const pain =
    input.pains.length === 0
      ? 0
      : Math.round(input.pains.reduce((s, p) => s + p.confidence, 0) / input.pains.length);

  // TIMING: stärkster Trigger; ohne Trigger bleibt Timing niedrig (Basis aus buyingSignals)
  const strongestTrigger = input.triggers.reduce((max, t) => Math.max(max, t.relevance), 0);
  const buyingBase = pct(b("buyingSignals")?.points ?? 0, b("buyingSignals")?.max ?? 15);
  const timing = Math.max(strongestTrigger, Math.round(buyingBase * 0.4));

  // CONTACTABILITY: Entscheider-Zugang + erreichbare Kanäle der Entscheider
  const dmAccess = pct(b("decisionMakerAccess")?.points ?? 0, b("decisionMakerAccess")?.max ?? 10);
  const decisionMakers = input.contacts.filter((c) => c.isDecisionMaker);
  const channelBonus = decisionMakers.some((c) => c.channels.some((ch) => ch.active)) ? 10 : 0;
  const contactability = Math.min(100, dmAccess + channelBonus);

  const total = Math.round(
    WEIGHTS.fit * fit +
      WEIGHTS.pain * pain +
      WEIGHTS.timing * timing +
      WEIGHTS.contactability * contactability,
  );

  return { companyId: input.companyId, fit, pain, timing, contactability, total };
}

export const OPPORTUNITY_LABELS: Record<keyof Omit<OpportunityScore, "companyId" | "total">, string> = {
  fit: "Fit",
  pain: "Pain",
  timing: "Timing",
  contactability: "Contactability",
};
