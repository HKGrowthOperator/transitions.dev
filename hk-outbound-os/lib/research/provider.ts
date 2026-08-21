import type {
  BusinessModel,
  Channel,
  CompanyKind,
  FactKind,
  OpenQuestion,
  PainCatalogId,
  Persona,
  ScoreDimension,
  Source,
  TriggerId,
} from "../types";

/**
 * ResearchProvider — die Schnittstelle zwischen Pipeline und KI.
 *
 * Die Pipeline (engine.ts) ist deterministisch: IDs, Scoring-Aggregation,
 * Ranking, Task-Erzeugung. Der Provider liefert die "Roh-Recherche" — das,
 * was Claude aus öffentlichen Quellen ableitet. Zwei Implementierungen:
 *
 *   MockResearchProvider   — deterministisch, für Entwicklung/Demo (Default)
 *   ClaudeResearchProvider — Claude API, aktiv sobald ANTHROPIC_API_KEY gesetzt ist
 *
 * Weitere Enrichment-Quellen (Handelsregister, Job-Portale, …) docken später
 * als zusätzliche Provider an, deren Ergebnisse die Pipeline zusammenführt.
 */

export interface RawCompanyProfile {
  name: string;
  kind: CompanyKind;
  businessModel: BusinessModel;
  employeeEstimate: number | null;
  locations: string[];
  city: string | null;
  summary: string;
  knownSystems: string[];
  socialChannels: { channel: Channel | "website"; url: string; active: boolean }[];
}

export interface RawSignal {
  type: "hiring" | "growth" | "digitalization" | "process" | "social" | "other";
  title: string;
  detail: string;
  source: Source;
}

export interface RawDimension {
  dimension: ScoreDimension;
  ratio: number; // 0..1
  rationale: string;
}

export interface RawPainCandidate {
  catalogId: PainCatalogId;
  hypothesis: string;
  evidence: string;
  confidence: number; // 0..100
  source: Source;
}

export interface RawContact {
  name: string;
  role: string;
  persona: Persona;
  isDecisionMaker: boolean;
  decisionPower: "high" | "medium" | "low";
  painInfluence: "very_high" | "high" | "medium" | "low";
  caresAbout: string[];
  insightQuestion: string;
  channels: { channel: Channel; handle: string; active: boolean }[];
  email: string | null;
  source: Source;
}

export interface RawFact {
  label: string;
  value: string;
  kind: FactKind;
  confidence: number;
  source: Source;
}

export interface RawAngle {
  headline: string;
  avoid: string;
  angle: string;
}

export interface RawChannelPlan {
  archetype: string;
  rationale: string;
  steps: { order: number; channel: Channel | "task"; action: string }[];
}

export interface RawDraft {
  channel: Channel;
  whyNow: string;
  painRef: PainCatalogId | null;
  recommendedAction: string;
  message: string;
}

export interface RawTrigger {
  triggerId: TriggerId;
  title: string;
  detail: string;
  detectedAt: string;
  relevance: number; // 0..100
  angle: string;
  source: Source;
}

export interface RawResearch {
  profile: RawCompanyProfile;
  /** Datenpunkte mit Wissensebene: verified / estimate / hypothesis */
  facts: RawFact[];
  /** Was Discovery noch klären muss */
  openQuestions: OpenQuestion[];
  signals: RawSignal[];
  /** Why-now-Ereignisse — leer, wenn es keinen echten Anlass gibt */
  triggers: RawTrigger[];
  dimensions: RawDimension[];
  painCandidates: RawPainCandidate[];
  contacts: RawContact[];
  angle: RawAngle;
  channelPlan: RawChannelPlan;
  drafts: RawDraft[];
}

export interface ResearchProvider {
  readonly name: string;
  research(domain: string): Promise<RawResearch>;
}
