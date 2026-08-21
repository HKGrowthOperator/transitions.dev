/**
 * HK Outbound OS — Domain-Typen.
 *
 * Grundprinzip des Systems: Vermutungen werden nie als Fakten dargestellt.
 * Alles, was aus Recherche abgeleitet ist, trägt hypothesis/evidence/
 * confidence/source. Harte Fakten (Impressum, Website-Text) tragen eine
 * Quelle. Diese Trennung zieht sich durch alle Typen.
 */

// ---------------------------------------------------------------------------
// Basis
// ---------------------------------------------------------------------------

export type Id = string;

export type CompanyKind = "industrial" | "craft" | "service" | "unknown";
export type BusinessModel = "project" | "recurring" | "mixed" | "unknown";
export type Priority = "A" | "B" | "C";

/** Quelle einer Information — Pflicht bei jedem abgeleiteten Datum. */
export interface Source {
  /** z. B. "website:/karriere", "impressum", "jobs:indeed", "social:instagram" */
  ref: string;
  /** Wörtliches Zitat oder knappe Beschreibung des Fundstücks */
  excerpt?: string;
  retrievedAt: string; // ISO timestamp
}

// ---------------------------------------------------------------------------
// Evidence & Data Confidence — die drei Wissensebenen
//
// FACT (verified) / ESTIMATE (geschätzt) / HYPOTHESIS (vermutet) dürfen nie
// vermischt werden. Jedes relevante Datum trägt Wert, Quelle, Zeitpunkt,
// Confidence und seine Ebene. Das ist die Grundlage des Evidence Graph.
// ---------------------------------------------------------------------------

export type FactKind = "verified" | "estimate" | "hypothesis";

export interface AccountFact {
  id: Id;
  companyId: Id;
  /** z. B. "Mitarbeiterzahl", "Geschäftsführung", "Standorte" */
  label: string;
  value: string;
  kind: FactKind;
  /** 0–100; verified = 95–100, estimate typ. 50–90, hypothesis < 80 */
  confidence: number;
  source: Source;
}

/** Offene Punkte für Discovery: „Was müssen wir noch klären?“ */
export interface OpenQuestion {
  label: string;
  /** Warum die Antwort für den Sales Case relevant ist */
  why: string;
}

// ---------------------------------------------------------------------------
// Company / Account
// ---------------------------------------------------------------------------

export interface Company {
  id: Id;
  domain: string;
  name: string;
  kind: CompanyKind;
  businessModel: BusinessModel;
  /** Grobe Mitarbeiterzahl, wenn öffentlich ableitbar */
  employeeEstimate: number | null;
  locations: string[];
  city: string | null;
  /** Was die Firma produziert / leistet, in einem Satz */
  summary: string;
  /** Öffentlich erkennbare Systeme (ERP, Shop, Tools) */
  knownSystems: string[];
  socialChannels: { channel: Channel | "website"; url: string; active: boolean }[];
  researchStatus: "none" | "running" | "done" | "failed";
  researchedAt: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Signale
// ---------------------------------------------------------------------------

export type SignalType =
  | "hiring"          // Stellenanzeigen
  | "growth"          // Wachstumssignale
  | "digitalization"  // Digitalisierungssignale
  | "process"         // Prozesshinweise (Projektgeschäft, Montage, …)
  | "social"          // aktive Social-Kanäle
  | "other";

export interface ResearchSignal {
  id: Id;
  companyId: Id;
  type: SignalType;
  title: string;
  detail: string;
  source: Source;
}

// ---------------------------------------------------------------------------
// Scoring (HK Lead Score, 0–100)
// ---------------------------------------------------------------------------

export const SCORE_WEIGHTS = {
  icpFit: 30,
  processComplexity: 25,
  automationPotential: 20,
  buyingSignals: 15,
  decisionMakerAccess: 10,
} as const;

export type ScoreDimension = keyof typeof SCORE_WEIGHTS;

export interface ScoreBreakdown {
  dimension: ScoreDimension;
  points: number; // erreichte Punkte
  max: number;    // Gewicht der Dimension
  rationale: string;
}

export interface AccountScore {
  id: Id;
  companyId: Id;
  total: number; // 0–100
  priority: Priority;
  breakdown: ScoreBreakdown[];
  scoredAt: string;
}

/** Unter dieser Schwelle fasst der Vertrieb den Account zunächst nicht an. */
export const SCORE_ACTION_THRESHOLD = 65;

// ---------------------------------------------------------------------------
// Pain Engine
// ---------------------------------------------------------------------------

/** Katalog-IDs der 15 Prozess-Pains (siehe lib/pain-engine/catalog.ts). */
export type PainCatalogId =
  | "inquiry-intake"
  | "manual-email-sorting"
  | "order-capture"
  | "internal-handover"
  | "missing-order-status"
  | "employee-assignment"
  | "working-times"
  | "material-project-costs"
  | "target-actual-deviation"
  | "post-calculation"
  | "delayed-projects"
  | "invoicing"
  | "duplicate-data-entry"
  | "excel-paper-islands"
  | "missing-management-overview";

export interface PainHypothesis {
  id: Id;
  companyId: Id;
  catalogId: PainCatalogId;
  /** Formulierte Hypothese — nie als Fakt formuliert */
  hypothesis: string;
  /** Woraus die Hypothese abgeleitet wurde */
  evidence: string;
  /** 0–100 */
  confidence: number;
  source: Source;
  rank: number; // 1..3 = Top 3
}

// ---------------------------------------------------------------------------
// Kontakte / Entscheider
// ---------------------------------------------------------------------------

export type Channel = "linkedin" | "instagram" | "email" | "phone";

/**
 * § 7 UWG: Werbe-E-Mails brauchen grundsätzlich vorherige ausdrückliche
 * Einwilligung; § 7 Abs. 3 UWG enthält eine enge Bestandskundenausnahme.
 * E-Mail-Versand ist nur möglich, wenn der Status es erlaubt UND eine
 * Rechtsgrundlage mit Nachweis hinterlegt ist (lib/compliance/email-gate.ts).
 */
export type EmailStatus =
  | "unknown"
  | "permission_obtained"
  | "existing_customer_exception"
  | "inbound"
  | "blocked";

export interface EmailLegalBasis {
  legalBasis: string; // z. B. "Einwilligung § 7 Abs. 2 Nr. 2 UWG"
  source: string;     // woher die Freigabe stammt
  date: string;       // ISO
  proof: string;      // Nachweis (Link, Dokument, Gesprächsnotiz)
}

/** Rolle im Buying Committee — bestimmt Sicht und Ansprache. */
export type Persona = "ceo" | "commercial" | "operations" | "backoffice" | "it" | "other";

export interface Contact {
  id: Id;
  companyId: Id;
  name: string;
  role: string;
  persona: Persona;
  isDecisionMaker: boolean;
  /** Buying-Committee-Einordnung */
  decisionPower: "high" | "medium" | "low";
  painInfluence: "very_high" | "high" | "medium" | "low";
  /** Was diese Persona wirklich interessiert (Marge, Ablauf, Rechnung, …) */
  caresAbout: string[];
  /** Persona-spezifische One-Insight-Frage — dieselbe Plattform, andere Story */
  insightQuestion: string;
  channels: { channel: Channel; handle: string; active: boolean }[];
  emailStatus: EmailStatus;
  emailLegalBasis: EmailLegalBasis | null;
  email: string | null;
  source: Source;
}

// ---------------------------------------------------------------------------
// Outreach
// ---------------------------------------------------------------------------

export type DraftStatus = "draft" | "approved" | "rejected" | "sent_manually";

export interface OutreachDraft {
  id: Id;
  companyId: Id;
  contactId: Id | null;
  channel: Channel;
  /** Warum jetzt — die Begründung, die der Vertrieb sieht */
  whyNow: string;
  /** Bezug auf die Pain-Hypothese */
  painRef: PainCatalogId | null;
  recommendedAction: string; // z. B. "Connect", "DM nach Interaktion", "Call"
  message: string;
  status: DraftStatus;
  createdAt: string;
  decidedAt: string | null;
}

export interface ChannelPlanStep {
  order: number;
  channel: Channel | "task";
  action: string;
}

export interface ChannelPlan {
  companyId: Id;
  archetype: string; // z. B. "GF stark auf LinkedIn"
  rationale: string;
  steps: ChannelPlanStep[];
}

export interface SalesAngle {
  companyId: Id;
  headline: string;
  /** Was NICHT verkauft wird (z. B. nicht "KI-Automatisierung") */
  avoid: string;
  angle: string;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export type TaskStatus = "open" | "done" | "snoozed";

export interface SalesTask {
  id: Id;
  companyId: Id | null;
  contactId: Id | null;
  title: string;
  detail: string;
  dueAt: string | null;
  status: TaskStatus;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Suppression (kanalübergreifend, global)
// ---------------------------------------------------------------------------

export type SuppressionScope = "contact" | "company" | "domain";

export interface SuppressionEntry {
  id: Id;
  scope: SuppressionScope;
  /** contactId, companyId oder Domain (z. B. "unternehmen.de") */
  value: string;
  reason: string; // z. B. "explicit opt-out"
  createdAt: string;
  createdBy: string;
}

// ---------------------------------------------------------------------------
// Replies (V2 — Typen bereits definiert, Engine vorbereitet)
// ---------------------------------------------------------------------------

export type ReplyIntent =
  | "positive"
  | "question"
  | "timing"
  | "not_interested"
  | "unsubscribe";

export interface ReplyClassification {
  intent: ReplyIntent;
  confidence: number;
  nextAction: string;
  followUpAt: string | null;
}

// ---------------------------------------------------------------------------
// Trigger Radar — Outreach nur bei einem „Why now“
// ---------------------------------------------------------------------------

/** Katalog-IDs der Why-now-Trigger (siehe lib/triggers/catalog.ts). */
export type TriggerId =
  | "hiring-dispatcher"
  | "hiring-commercial"
  | "hiring-project-lead"
  | "hiring-calculator"
  | "growth"
  | "new-location"
  | "hiring-surge"
  | "new-production"
  | "new-management"
  | "erp-digitalization"
  | "qm-role"
  | "new-service-unit"
  | "hiring-field-staff";

export interface TriggerEvent {
  id: Id;
  companyId: Id;
  triggerId: TriggerId;
  /** z. B. „Kaufmännischer Mitarbeiter für Auftragsabwicklung gesucht“ */
  title: string;
  detail: string;
  /** Wann das Signal öffentlich wurde (z. B. Veröffentlichungsdatum der Anzeige) */
  detectedAt: string;
  /** 0–100: Wie stark spricht dieser Trigger für unser Produkt — jetzt? */
  relevance: number;
  /** Produktspezifischer Gesprächsanlass (nie „wir ersetzen Ihren Mitarbeiter“) */
  angle: string;
  source: Source;
}

/**
 * Ohne mindestens einen Trigger über dieser Relevanz bleibt Outreach gesperrt —
 * gute ICPs ohne Why-now landen auf Beobachtung, nicht in der Sequenz.
 */
export const WHY_NOW_RELEVANCE_THRESHOLD = 60;

// ---------------------------------------------------------------------------
// Process X-Ray — „Correct our AI“-Feedback (Stimmt / Teilweise / Stimmt nicht)
// ---------------------------------------------------------------------------

export type XrayVerdict = "confirmed" | "partial" | "rejected";

export interface XrayFeedback {
  id: Id;
  companyId: Id;
  /** Bewertete Hypothese — oder "none" („trifft alles nicht zu“, ganzes Modell) */
  choice: PainCatalogId | "none";
  verdict: XrayVerdict;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Lifecycle State Machine
// ---------------------------------------------------------------------------

export type LifecycleState =
  | "discovered"
  | "researched"
  | "disqualified"
  | "watching" // qualifiziert, aber kein Why-now — Radar überwacht
  | "triggered" // Why-now eingetreten
  | "outreach_ready" // Entwürfe warten auf Freigabe
  | "contacted"
  | "engaged" // Empfänger hat reagiert (X-Ray-Feedback, Reply)
  | "meeting"
  | "qualified_opportunity"
  | "proposal"
  | "closed_won"
  | "closed_lost"
  | "not_now"
  | "suppressed";

// ---------------------------------------------------------------------------
// Account Memory — das System startet bei einem Lead nie wieder bei null
// ---------------------------------------------------------------------------

export type MemoryKind =
  | "pain_confirmed"
  | "pain_partial"
  | "assumption_rejected"
  | "do_not_claim" // z. B. "Excel-Nutzung unbekannt — nicht behaupten"
  | "timing"
  | "promise"
  | "note";

export interface MemoryEntry {
  id: Id;
  companyId: Id;
  kind: MemoryKind;
  text: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Opportunity Score — vier transparente Scores statt einer magischen Zahl
// ---------------------------------------------------------------------------

export interface OpportunityScore {
  companyId: Id;
  fit: number; // Passt die Firma? (aus ICP/Prozess/Automatisierung)
  pain: number; // Wie wahrscheinlich ist relevanter Prozess-Pain?
  timing: number; // Warum jetzt? (aus Trigger-Relevanz)
  contactability: number; // Kommen wir an die richtigen Personen?
  total: number; // gewichtetes Gesamt
}

// ---------------------------------------------------------------------------
// Play-Learning-System — Trigger + Pain + CTA + Kanal → gemessene Wirkung
// ---------------------------------------------------------------------------

/**
 * Ein Play ist die volle Kombination Industry + Trigger + Persona + Pain +
 * Angle + Proof + Kanal + CTA. Der Funnel wird bis zum Umsatz gemessen —
 * nie nur bis zur Reply Rate: „Nachkalkulation“ kann 7 % weniger Antworten
 * bringen und trotzdem 2× mehr qualifizierte Termine erzeugen.
 */
export interface Play {
  id: Id;
  industry: string | null;
  triggerId: TriggerId | null; // null = kein Trigger (Vergleichsgruppe)
  persona: Persona | null;
  painId: PainCatalogId | null;
  angle: string | null;
  proof: string | null; // Referenz auf Proof-Asset, z. B. "case_werkzeugbau_02"
  cta: string;
  channel: Channel;
  // Funnel — bis zum Umsatz:
  contacts: number;
  replies: number;
  positiveReplies: number;
  meetings: number;
  qualifiedOpps: number;
  proposals: number;
  won: number;
  revenue: number; // €
}

export type PlayVerdict = "amplify" | "observe" | "retire";

// ---------------------------------------------------------------------------
// Revenue Outcome Tracking — Attribution bis auf die Hypothese
// ---------------------------------------------------------------------------

export interface RevenueOutcome {
  id: Id;
  companyId: Id;
  result: "won" | "lost";
  revenue: number; // € (0 bei lost)
  playId: Id | null;
  originalTriggerId: TriggerId | null;
  initialPainId: PainCatalogId | null;
  confirmedPainIds: PainCatalogId[];
  firstPersona: Persona | null;
  winningPersona: Persona | null;
  firstChannel: Channel | null;
  winningAngle: string | null;
  winningProof: string | null;
  salesCycleDays: number | null;
  /** Loss Intelligence: Grund + „hätte man es früher erkennen können?“ */
  lossReason: string | null;
  lossLearning: string | null;
  closedAt: string;
}

// ---------------------------------------------------------------------------
// Research-Ergebnis (Pipeline-Output)
// ---------------------------------------------------------------------------

export interface ResearchResult {
  company: Company;
  signals: ResearchSignal[];
  score: AccountScore;
  opportunity: OpportunityScore;
  facts: AccountFact[];
  openQuestions: OpenQuestion[];
  pains: PainHypothesis[];
  contacts: Contact[];
  angle: SalesAngle;
  channelPlan: ChannelPlan;
  drafts: OutreachDraft[];
  tasks: SalesTask[];
  triggers: TriggerEvent[];
}

/**
 * Oberste Produktregel (Nordstern):
 * The system must never optimize for outreach volume. It must optimize for
 * the probability of creating qualified revenue from the smallest number of
 * high-quality account actions.
 */
export const PRODUCT_RULE =
  "Nie auf Outreach-Volumen optimieren — immer auf die Wahrscheinlichkeit, aus möglichst wenigen hochwertigen Account-Aktionen qualifizierten Umsatz zu erzeugen.";
