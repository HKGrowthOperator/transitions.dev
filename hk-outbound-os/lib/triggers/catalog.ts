import type { TriggerId } from "../types";

/**
 * Trigger Radar — der Why-now-Katalog.
 *
 * Kein Account wird nur wegen gutem ICP-Fit kontaktiert. Erst wenn eines
 * dieser öffentlich erkennbaren Ereignisse eintritt, entsteht ein echter
 * Anlass. Jeder Trigger bringt eine produktspezifische Angle-Richtung mit —
 * die Grundregel steht in jedem Angle: Wir ersetzen niemandes Mitarbeiter,
 * wir prüfen, welcher Teil der administrativen Arbeit automatisierbar ist,
 * BEVOR zusätzliche Kapazität aufgebaut wird.
 */
export interface TriggerCatalogEntry {
  id: TriggerId;
  label: string;
  /** Woran der Trigger öffentlich erkennbar ist */
  detection: string;
  /** Warum das für unser Produkt relevant ist */
  relevanceHint: string;
  /** Basis-Relevanz 0–100 (Recherche darf je nach Kontext abweichen) */
  baseRelevance: number;
}

export const TRIGGER_CATALOG: TriggerCatalogEntry[] = [
  {
    id: "hiring-commercial",
    label: "Kaufmännischer Mitarbeiter gesucht",
    detection: "Stellenanzeige Auftragsabwicklung / Sachbearbeitung / Backoffice",
    relevanceHint: "Auftragsabwicklung wird personell skaliert — genau der Prozess, den Stufe 1 automatisiert.",
    baseRelevance: 90,
  },
  {
    id: "hiring-dispatcher",
    label: "Disponent gesucht",
    detection: "Stellenanzeige Disposition / Einsatzplanung",
    relevanceHint: "Mitarbeiterzuweisung und Einsatzplanung stoßen an ihre Grenze (Stufe 2).",
    baseRelevance: 85,
  },
  {
    id: "hiring-calculator",
    label: "Kalkulator gesucht",
    detection: "Stellenanzeige Kalkulation / Arbeitsvorbereitung",
    relevanceHint: "Kalkulation und Nachkalkulation sind Engpass — Soll/Ist-Transparenz trifft direkt.",
    baseRelevance: 85,
  },
  {
    id: "hiring-project-lead",
    label: "Projektleiter gesucht",
    detection: "Stellenanzeige Projektleitung",
    relevanceHint: "Mehr parallele Projekte als Übersicht — Statustransparenz wird akut.",
    baseRelevance: 75,
  },
  {
    id: "hiring-surge",
    label: "Viele neue Stellenanzeigen",
    detection: "Auffällige Häufung offener Stellen in kurzer Zeit",
    relevanceHint: "Wachstumsschub — Prozesse, die bei 15 MA funktionierten, brechen bei 30.",
    baseRelevance: 70,
  },
  {
    id: "hiring-field-staff",
    label: "Monteure/Außendienst gesucht",
    detection: "Stellenanzeigen Montage / Service-Außendienst",
    relevanceHint: "Mehr Übergaben Büro ↔ Baustelle: Zeiten, Status, Rückfragen (Stufe 2).",
    baseRelevance: 70,
  },
  {
    id: "growth",
    label: "Wachstum",
    detection: "Presse, Website-News, deutlich gewachsene Teamseite",
    relevanceHint: "Auftragsvolumen wächst schneller als die Verwaltung.",
    baseRelevance: 65,
  },
  {
    id: "new-location",
    label: "Neue Niederlassung",
    detection: "Neuer Standort auf Website / Presse / Registeränderung",
    relevanceHint: "Standortübergreifende Übergaben ohne gemeinsames System.",
    baseRelevance: 75,
  },
  {
    id: "new-production",
    label: "Neue Produktion / Halle",
    detection: "Bauprojekt, Investitionsmeldung, neue Fertigungslinie",
    relevanceHint: "Kapazität wächst — die Auftragssteuerung muss mitwachsen.",
    baseRelevance: 70,
  },
  {
    id: "new-management",
    label: "Neuer Geschäftsführer",
    detection: "Registeränderung, Website, Presse",
    relevanceHint: "Neue Führung hinterfragt Abläufe — bestes Zeitfenster für Prozessthemen.",
    baseRelevance: 80,
  },
  {
    id: "erp-digitalization",
    label: "ERP-/Digitalisierungsprojekt",
    detection: "Stellenanzeige ERP/IT, Förderprojekt, Presse",
    relevanceHint: "Digitalisierung ist beschlossen — Frage ist nur, wer die Lücken schließt.",
    baseRelevance: 85,
  },
  {
    id: "qm-role",
    label: "Qualitätsmanagement-Stelle",
    detection: "Stellenanzeige QM / QS",
    relevanceHint: "Dokumentations- und Nachverfolgungsdruck steigt — Papier/Excel wird zum Risiko.",
    baseRelevance: 60,
  },
  {
    id: "new-service-unit",
    label: "Neue Serviceabteilung",
    detection: "Neues Serviceangebot auf Website / Stellenanzeigen Service",
    relevanceHint: "Wiederkehrende Serviceaufträge brauchen andere Abläufe als Projektgeschäft.",
    baseRelevance: 70,
  },
];

export const triggerById = (id: TriggerId): TriggerCatalogEntry => {
  const entry = TRIGGER_CATALOG.find((t) => t.id === id);
  if (!entry) throw new Error(`Unknown trigger id: ${id}`);
  return entry;
};
