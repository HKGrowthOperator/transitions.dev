import {
  SCORE_WEIGHTS,
  SCORE_ACTION_THRESHOLD,
  type AccountScore,
  type Priority,
  type ScoreBreakdown,
  type ScoreDimension,
} from "../types";

/**
 * HK Lead Score: 0–100, gewichtet über fünf Dimensionen.
 *
 *   ICP-Fit                 30
 *   Prozesskomplexität      25
 *   Automatisierungspotenzial 20
 *   Kaufsignal              15
 *   Entscheider erreichbar  10
 *
 * Die Punkte je Dimension kommen aus der Research Engine (Claude bewertet
 * anhand des Katalogs und der gefundenen Signale). Diese Datei enthält die
 * deterministische Aggregations- und Priorisierungslogik — sie ist bewusst
 * KI-frei, damit Scores reproduzierbar und testbar bleiben.
 */

export interface DimensionInput {
  dimension: ScoreDimension;
  /** 0..1 — Anteil der erreichbaren Punkte */
  ratio: number;
  rationale: string;
}

export function clampRatio(ratio: number): number {
  if (Number.isNaN(ratio)) return 0;
  return Math.min(1, Math.max(0, ratio));
}

export function buildBreakdown(inputs: DimensionInput[]): ScoreBreakdown[] {
  return (Object.keys(SCORE_WEIGHTS) as ScoreDimension[]).map((dimension) => {
    const max = SCORE_WEIGHTS[dimension];
    const input = inputs.find((i) => i.dimension === dimension);
    const ratio = clampRatio(input?.ratio ?? 0);
    return {
      dimension,
      max,
      points: Math.round(ratio * max),
      rationale: input?.rationale ?? "Keine Daten — 0 Punkte.",
    };
  });
}

export function totalScore(breakdown: ScoreBreakdown[]): number {
  return breakdown.reduce((sum, b) => sum + b.points, 0);
}

export function priorityFor(total: number): Priority {
  if (total >= 80) return "A";
  if (total >= SCORE_ACTION_THRESHOLD) return "B";
  return "C";
}

export function isActionable(total: number): boolean {
  return total >= SCORE_ACTION_THRESHOLD;
}

export function assembleScore(
  companyId: string,
  inputs: DimensionInput[],
  now: () => string = () => new Date().toISOString(),
): AccountScore {
  const breakdown = buildBreakdown(inputs);
  const total = totalScore(breakdown);
  return {
    id: `score_${companyId}`,
    companyId,
    total,
    priority: priorityFor(total),
    breakdown,
    scoredAt: now(),
  };
}

export const DIMENSION_LABELS: Record<ScoreDimension, string> = {
  icpFit: "ICP-Fit",
  processComplexity: "Prozesskomplexität",
  automationPotential: "Automatisierungspotenzial",
  buyingSignals: "Kaufsignal",
  decisionMakerAccess: "Entscheider erreichbar",
};
