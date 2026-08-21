import type {
  AccountScore,
  ChannelPlan,
  Company,
  Contact,
  DraftStatus,
  OutreachDraft,
  PainHypothesis,
  Play,
  ResearchResult,
  ResearchSignal,
  SalesAngle,
  SalesTask,
  SuppressionEntry,
  SuppressionScope,
  TaskStatus,
  TriggerEvent,
  XrayFeedback,
} from "../types";

/**
 * Store-Interface — die einzige Datenzugriffsschicht der App.
 *
 * Implementierungen:
 *   MemoryStore   — In-Memory mit Seed-Daten (Default für Entwicklung/Demo)
 *   SupabaseStore — Postgres/Supabase (aktiv sobald SUPABASE_URL gesetzt ist;
 *                   Schema: database/schema.sql)
 *
 * Alle UI-Routen und API-Handler sprechen ausschließlich mit diesem Interface,
 * nie direkt mit Supabase/Postgres — dadurch bleiben HubSpot-Sync, E-Mail-
 * Provider und weitere Enrichment-APIs reine Adapter-Fragen.
 */

export interface AccountBundle {
  company: Company;
  score: AccountScore | null;
  signals: ResearchSignal[];
  pains: PainHypothesis[];
  contacts: Contact[];
  angle: SalesAngle | null;
  channelPlan: ChannelPlan | null;
  drafts: OutreachDraft[];
  tasks: SalesTask[];
  triggers: TriggerEvent[];
}

export interface Store {
  listCompanies(): Promise<Company[]>;
  getCompanyByDomain(domain: string): Promise<Company | null>;
  getAccountBundle(companyId: string): Promise<AccountBundle | null>;
  getAccountBundleByDomain(domain: string): Promise<AccountBundle | null>;

  saveResearchResult(result: ResearchResult): Promise<void>;

  listContacts(): Promise<Contact[]>;
  listDrafts(status?: DraftStatus): Promise<OutreachDraft[]>;
  updateDraftStatus(draftId: string, status: DraftStatus): Promise<OutreachDraft | null>;

  listTasks(): Promise<SalesTask[]>;
  addTask(task: Omit<SalesTask, "id" | "createdAt" | "status">): Promise<SalesTask>;
  updateTaskStatus(taskId: string, status: TaskStatus): Promise<SalesTask | null>;

  /** Trigger Radar: alle Why-now-Ereignisse über alle Accounts */
  listTriggers(): Promise<TriggerEvent[]>;

  /** „Correct our AI“-Antworten von der öffentlichen X-Ray-Seite */
  addXrayFeedback(feedback: Omit<XrayFeedback, "id" | "createdAt">): Promise<XrayFeedback>;
  listXrayFeedback(companyId?: string): Promise<XrayFeedback[]>;

  /** Play-Learning-System (V1: Seed-Daten; V2 schreibt aus Touches/Replies fort) */
  listPlays(): Promise<Play[]>;

  listSuppression(): Promise<SuppressionEntry[]>;
  addSuppression(entry: {
    scope: SuppressionScope;
    value: string;
    reason: string;
    createdBy: string;
  }): Promise<SuppressionEntry>;
  removeSuppression(id: string): Promise<boolean>;
}
