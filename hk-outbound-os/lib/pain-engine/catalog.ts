import type { PainCatalogId } from "../types";

/**
 * Der Pain-Katalog: die 15 Prozessprobleme, nach denen die Research Engine
 * bei jedem Unternehmen sucht. Jeder Eintrag beschreibt, welche öffentlichen
 * Indikatoren die Hypothese stützen können — die Engine erfindet keine
 * Probleme, sie leitet Wahrscheinlichkeiten aus Indikatoren ab.
 */
export interface PainCatalogEntry {
  id: PainCatalogId;
  ordinal: number; // 01–15
  label: string;
  description: string;
  /** Öffentliche Indikatoren, die die Hypothese stützen */
  indicators: string[];
  /** Welche Produktstufe das Problem adressiert */
  productStage: 1 | 2 | 3;
}

export const PAIN_CATALOG: PainCatalogEntry[] = [
  {
    id: "inquiry-intake",
    ordinal: 1,
    label: "Anfrageeingang",
    description: "Anfragen kommen unstrukturiert über E-Mail, Telefon und Formulare herein.",
    indicators: ["Kontaktformular ohne Struktur", "mehrere Kontakt-E-Mail-Adressen", "individuelles Projektgeschäft"],
    productStage: 1,
  },
  {
    id: "manual-email-sorting",
    ordinal: 2,
    label: "Manuelle E-Mail-Sortierung",
    description: "Eingehende Mails werden von Hand gesichtet, verteilt und priorisiert.",
    indicators: ["zentrale info@-Adresse", "keine erkennbare Ticket-/Portal-Lösung"],
    productStage: 1,
  },
  {
    id: "order-capture",
    ordinal: 3,
    label: "Auftragserfassung",
    description: "Aufträge werden manuell aus Anfragen und Angeboten übertragen.",
    indicators: ["individuelle Angebote/Kalkulationen", "kein erkennbares Kundenportal"],
    productStage: 1,
  },
  {
    id: "internal-handover",
    ordinal: 4,
    label: "Interne Weitergabe",
    description: "Übergaben zwischen Vertrieb, Kalkulation, Arbeitsvorbereitung und Ausführung laufen manuell.",
    indicators: ["Projektgeschäft", "Montage/Außendienst", "mehrere Standorte", "mehrere Gewerke"],
    productStage: 1,
  },
  {
    id: "missing-order-status",
    ordinal: 5,
    label: "Fehlender Auftragsstatus",
    description: "Niemand sieht auf einen Blick, wo ein Auftrag gerade steht.",
    indicators: ["Projektgeschäft mit vielen parallelen Aufträgen", "wachsende Auftragslage"],
    productStage: 2,
  },
  {
    id: "employee-assignment",
    ordinal: 6,
    label: "Mitarbeiterzuweisung",
    description: "Einsatzplanung von Mitarbeitern auf Aufträge erfolgt per Zuruf, Telefon oder Whiteboard.",
    indicators: ["Montage-Teams", "Außendienst", "Stellenanzeigen für gewerbliche Mitarbeiter"],
    productStage: 2,
  },
  {
    id: "working-times",
    ordinal: 7,
    label: "Arbeitszeiten",
    description: "Arbeits- und Projektzeiten werden auf Papier oder in Excel erfasst.",
    indicators: ["gewerbliche Mitarbeiter", "Baustellen-/Montageeinsätze", "keine erkennbare Zeiterfassungslösung"],
    productStage: 2,
  },
  {
    id: "material-project-costs",
    ordinal: 8,
    label: "Material-/Projektkosten",
    description: "Materialverbrauch und Projektkosten sind erst nach Projektende sichtbar.",
    indicators: ["materialintensive Fertigung", "Projektgeschäft", "individuelle Kalkulationen"],
    productStage: 2,
  },
  {
    id: "target-actual-deviation",
    ordinal: 9,
    label: "Soll-Ist-Abweichung",
    description: "Abweichungen zwischen Kalkulation und Realität fallen zu spät auf.",
    indicators: ["individuelle Angebote", "lange Projektlaufzeiten"],
    productStage: 2,
  },
  {
    id: "post-calculation",
    ordinal: 10,
    label: "Nachkalkulation",
    description: "Nachkalkulation passiert selten, spät oder gar nicht.",
    indicators: ["Projektgeschäft", "kleine kaufmännische Teams"],
    productStage: 2,
  },
  {
    id: "delayed-projects",
    ordinal: 11,
    label: "Verzögerte Projekte",
    description: "Verzögerungen werden erst sichtbar, wenn der Kunde nachfragt.",
    indicators: ["Terminaussagen auf der Website", "viele parallele Projekte", "Fachkräftemangel-Signale"],
    productStage: 2,
  },
  {
    id: "invoicing",
    ordinal: 12,
    label: "Rechnungsstellung",
    description: "Rechnungen entstehen verspätet, weil Leistungs- und Zeitdaten fehlen.",
    indicators: ["Projektgeschäft", "Abschlags-/Schlussrechnungslogik im Gewerk üblich"],
    productStage: 3,
  },
  {
    id: "duplicate-data-entry",
    ordinal: 13,
    label: "Doppelte Dateneingabe",
    description: "Dieselben Daten werden mehrfach in verschiedene Systeme getippt.",
    indicators: ["mehrere erkennbare Insellösungen", "gewachsene Systemlandschaft"],
    productStage: 3,
  },
  {
    id: "excel-paper-islands",
    ordinal: 14,
    label: "Excel-/Papier-Inseln",
    description: "Kernprozesse leben in Excel-Listen und Papierordnern.",
    indicators: ["kein erkennbares ERP", "inhabergeführt", "gewachsene Strukturen"],
    productStage: 1,
  },
  {
    id: "missing-management-overview",
    ordinal: 15,
    label: "Fehlende Geschäftsführungsübersicht",
    description: "Die Geschäftsführung hat keine laufende Übersicht über Aufträge, Kosten und Auslastung.",
    indicators: ["inhabergeführt", "GF operativ eingebunden", "Wachstum"],
    productStage: 2,
  },
];

export const painById = (id: PainCatalogId): PainCatalogEntry => {
  const entry = PAIN_CATALOG.find((p) => p.id === id);
  if (!entry) throw new Error(`Unknown pain catalog id: ${id}`);
  return entry;
};
