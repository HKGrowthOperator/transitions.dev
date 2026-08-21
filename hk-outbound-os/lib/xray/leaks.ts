import { painById } from "../pain-engine/catalog";
import type { PainCatalogId, PainHypothesis } from "../types";

/**
 * Process X-Ray — Aufbereitung der Pain-Hypothesen als „Prozesslecks“
 * für die öffentliche Analyse-Seite (analyse.<domain>/<firma>).
 *
 * Jede Hypothese wird einer Prozessstrecke zugeordnet (ANFRAGE → AUFTRAG usw.),
 * damit der Empfänger seinen Ablauf wiedererkennt statt eine Feature-Liste zu
 * lesen. Die Confidence bleibt sichtbar — das X-Ray behauptet nichts, es
 * zeigt Hypothesen mit Wahrscheinlichkeit.
 */

const STAGE_OF_PAIN: Record<PainCatalogId, string> = {
  "inquiry-intake": "ANFRAGE → AUFTRAG",
  "manual-email-sorting": "ANFRAGE → AUFTRAG",
  "order-capture": "ANFRAGE → AUFTRAG",
  "internal-handover": "ANFRAGE → AUFTRAG",
  "missing-order-status": "AUFTRAG → MITARBEITER",
  "employee-assignment": "AUFTRAG → MITARBEITER",
  "working-times": "AUSFÜHRUNG → NACHKALKULATION",
  "material-project-costs": "AUSFÜHRUNG → NACHKALKULATION",
  "target-actual-deviation": "AUSFÜHRUNG → NACHKALKULATION",
  "post-calculation": "AUSFÜHRUNG → NACHKALKULATION",
  "delayed-projects": "AUFTRAG → MITARBEITER",
  invoicing: "NACHKALKULATION → RECHNUNG",
  "duplicate-data-entry": "ANFRAGE → AUFTRAG",
  "excel-paper-islands": "AUFTRAG → MITARBEITER",
  "missing-management-overview": "AUFTRAG → GESCHÄFTSFÜHRUNG",
};

export interface XrayLeak {
  rank: number;
  stage: string;
  label: string;
  confidence: number;
  bottleneck: string; // „Möglicher Engpass: …“
  reasons: string[]; // „Warum wir das vermuten“ — aus der Evidenz
  catalogId: PainCatalogId;
}

export function toXrayLeaks(pains: PainHypothesis[]): XrayLeak[] {
  return [...pains]
    .sort((a, b) => a.rank - b.rank)
    .map((p) => ({
      rank: p.rank,
      stage: STAGE_OF_PAIN[p.catalogId],
      label: painById(p.catalogId).label,
      confidence: p.confidence,
      bottleneck: p.hypothesis,
      reasons: p.evidence
        .split(/;|\.(?:\s|$)/)
        .map((s) => s.trim())
        .filter((s) => s.length > 3)
        .slice(0, 3),
      catalogId: p.catalogId,
    }));
}

// ---------------------------------------------------------------------------
// € Process Leak — vorsichtige Aufwandsschätzung, immer mit
// ASSUMPTION / SOURCE / CALCULATION / CONFIDENCE und vom Empfänger korrigierbar.
// ---------------------------------------------------------------------------

export interface LeakAssumptions {
  ordersPerMonth: number;
  /** Ø administrative Minuten pro Auftrag (Übertragung + Rückfragen + Nachkalkulation) */
  adminMinutesPerOrder: number;
  /** Vollkosten €/h für kaufmännische Arbeit */
  hourlyRate: number;
}

export const DEFAULT_ASSUMPTIONS: LeakAssumptions = {
  ordersPerMonth: 30,
  adminMinutesPerOrder: 50, // 12 Übertragung + 18 Rückfragen + 20 Nachkalkulation
  hourlyRate: 38,
};

export interface LeakEstimate {
  hoursPerMonth: number;
  /** Unsicherheitsband ±25 % — wir kennen den Betrieb nicht von innen */
  costLow: number;
  costHigh: number;
  assumptions: { assumption: string; source: string }[];
  calculation: string;
  confidenceNote: string;
}

export function estimateLeak(a: LeakAssumptions): LeakEstimate {
  const hours = (a.ordersPerMonth * a.adminMinutesPerOrder) / 60;
  const cost = hours * a.hourlyRate;
  const round10 = (n: number) => Math.round(n / 10) * 10;

  return {
    hoursPerMonth: Math.round(hours),
    costLow: round10(cost * 0.75),
    costHigh: round10(cost * 1.25),
    assumptions: [
      {
        assumption: `${a.ordersPerMonth} Aufträge/Monat`,
        source: "Startwert aus Unternehmensgröße geschätzt — bitte korrigieren",
      },
      {
        assumption: `Ø ${a.adminMinutesPerOrder} Min. administrativer Aufwand je Auftrag`,
        source: "Branchentypische Richtwerte für manuelle Übertragung, Rückfragen und Nachkalkulation",
      },
      {
        assumption: `${a.hourlyRate} €/h Vollkosten kaufmännischer Arbeit`,
        source: "Konservativer Mittelwert — bitte an Ihren Betrieb anpassen",
      },
    ],
    calculation: `${a.ordersPerMonth} × ${a.adminMinutesPerOrder} Min ÷ 60 = ${hours.toFixed(1)} h/Monat × ${a.hourlyRate} €/h`,
    confidenceNote:
      "Schätzung mit ±25 % Unsicherheitsband auf Basis öffentlich verfügbarer Informationen — keine Aussage über Ihre internen Abläufe.",
  };
}
