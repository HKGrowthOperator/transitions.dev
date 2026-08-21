import type {
  AccountScore,
  ChannelPlan,
  Company,
  Contact,
  DraftStatus,
  OutreachDraft,
  PainHypothesis,
  ResearchResult,
  ResearchSignal,
  SalesAngle,
  SalesTask,
  SuppressionEntry,
  SuppressionScope,
  TaskStatus,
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
}

export interface Store {
  listCompanies(): Promise<Company[]>;
  getCompanyByDomain(domain: string): Promise<Company | null>;
  getAccountBundle(companyId: string): Promise<AccountBundle | null>;

  saveResearchResult(result: ResearchResult): Promise<void>;

  listContacts(): Promise<Contact[]>;
  listDrafts(status?: DraftStatus): Promise<OutreachDraft[]>;
  updateDraftStatus(draftId: string, status: DraftStatus): Promise<OutreachDraft | null>;

  listTasks(): Promise<SalesTask[]>;
  updateTaskStatus(taskId: string, status: TaskStatus): Promise<SalesTask | null>;

  listSuppression(): Promise<SuppressionEntry[]>;
  addSuppression(entry: {
    scope: SuppressionScope;
    value: string;
    reason: string;
    createdBy: string;
  }): Promise<SuppressionEntry>;
  removeSuppression(id: string): Promise<boolean>;
}
