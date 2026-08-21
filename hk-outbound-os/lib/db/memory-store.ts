import { MockResearchProvider } from "../research/mock-provider";
import { assembleResearchResult } from "../research/engine";
import type {
  Company,
  Contact,
  DraftStatus,
  MemoryEntry,
  OutreachDraft,
  Play,
  ResearchResult,
  SalesTask,
  SuppressionEntry,
  SuppressionScope,
  TaskStatus,
  TriggerEvent,
  XrayFeedback,
} from "../types";
import type { AccountBundle, Store } from "./store";

/**
 * In-Memory-Store mit Seed-Daten.
 *
 * Der Seed wird über den MockResearchProvider erzeugt — dieselbe Pipeline,
 * die auch echte Recherchen durchläuft. So gibt es keinen "Demo-Sonderweg":
 * was im Seed funktioniert, funktioniert auch mit Claude-Recherche.
 */

interface DbState {
  results: ResearchResult[];
  suppression: SuppressionEntry[];
  xrayFeedback: XrayFeedback[];
  extraTasks: SalesTask[];
  plays: Play[];
  memory: MemoryEntry[];
  seeded: boolean;
}

const globalState = globalThis as unknown as { __hkOutboundDb?: DbState };

function state(): DbState {
  if (!globalState.__hkOutboundDb) {
    globalState.__hkOutboundDb = {
      results: [],
      suppression: [],
      xrayFeedback: [],
      extraTasks: [],
      plays: [],
      memory: [],
      seeded: false,
    };
  }
  return globalState.__hkOutboundDb;
}

/**
 * Seed-Plays: zwei kontrastierende Beispiele, damit das Play-Learning von
 * Anfang an zeigt, wie Trigger+Pain+CTA+Kanal verglichen werden. Die Zahlen
 * sind Demo-Daten — echte Zähler schreibt V2 aus Touches und Replies fort.
 */
const SEED_PLAYS: Play[] = [
  {
    id: "play_041",
    industry: "Werkzeugbau",
    triggerId: "hiring-commercial",
    persona: "ceo",
    painId: "internal-handover",
    angle: "Wachsen, ohne dass die Verwaltung gleich mitwächst",
    proof: "case_werkzeugbau_02",
    cta: "„Wie lösen Sie aktuell die Übergabe zwischen Auftrag und Fertigung?“",
    channel: "phone",
    contacts: 128,
    replies: 31,
    positiveReplies: 19,
    meetings: 19,
    qualifiedOpps: 12,
    proposals: 8,
    won: 5,
    revenue: 118500,
  },
  {
    id: "play_seed_1",
    industry: "Maschinenbau",
    triggerId: "hiring-commercial",
    persona: "ceo",
    painId: "internal-handover",
    angle: "Übergaben sichtbar machen statt Kapazität aufbauen",
    proof: null,
    cta: "„Welche der drei Annahmen ist bei Ihnen am ehesten falsch?“",
    channel: "linkedin",
    contacts: 126,
    replies: 31,
    positiveReplies: 14,
    meetings: 8,
    qualifiedOpps: 5,
    proposals: 3,
    won: 2,
    revenue: 41000,
  },
  {
    id: "play_seed_2",
    industry: null,
    triggerId: "growth",
    persona: null,
    painId: null,
    angle: "Generisch „KI-Automatisierung“",
    proof: null,
    cta: "Generische Automatisierungs-Nachricht + Terminanfrage",
    channel: "email",
    contacts: 183,
    replies: 7,
    positiveReplies: 2,
    meetings: 1,
    qualifiedOpps: 0,
    proposals: 0,
    won: 0,
    revenue: 0,
  },
  {
    id: "play_seed_3",
    industry: "Elektrotechnik",
    triggerId: "hiring-dispatcher",
    persona: "operations",
    painId: "employee-assignment",
    angle: "Einsatzplanung ohne Zuruf und Whiteboard",
    proof: null,
    cta: "„Soll ich Ihnen die Prozessskizze schicken?“",
    channel: "linkedin",
    contacts: 18,
    replies: 5,
    positiveReplies: 3,
    meetings: 1,
    qualifiedOpps: 1,
    proposals: 0,
    won: 0,
    revenue: 0,
  },
];

const SEED_DOMAINS = [
  "mueller-maschinenbau.de",
  "kummer-werkzeugbau.de",
  "schreinerei-brandt.de",
  "elektro-hoffmann-gmbh.de",
  // Guter ICP OHNE Why-now-Trigger — demonstriert den Beobachtungs-Zweig
  // des Trigger Radars (Outreach bleibt gesperrt).
  "anlagenbau-peters.de",
];

async function ensureSeed(): Promise<void> {
  const s = state();
  if (s.seeded) return;
  s.seeded = true;

  const provider = new MockResearchProvider();
  for (const domain of SEED_DOMAINS) {
    const raw = await provider.research(domain);
    s.results.push(assembleResearchResult(domain, raw));
  }

  // Beispiel für ein aktives Domain-Opt-out, damit die Suppression-Ansicht
  // und das E-Mail-Gate von Anfang an demonstrierbar sind.
  s.plays = [...SEED_PLAYS];

  s.suppression.push({
    id: "sup_seed_1",
    scope: "domain",
    value: "keine-werbung-gmbh.de",
    reason: "explicit opt-out — „keine weiteren Nachrichten an @keine-werbung-gmbh.de“",
    createdAt: new Date().toISOString(),
    createdBy: "system-seed",
  });
}

function bundleOf(r: ResearchResult): AccountBundle {
  return {
    company: r.company,
    score: r.score,
    signals: r.signals,
    pains: r.pains,
    contacts: r.contacts,
    angle: r.angle,
    channelPlan: r.channelPlan,
    drafts: r.drafts,
    tasks: r.tasks,
    triggers: r.triggers,
    opportunity: r.opportunity ?? null,
    facts: r.facts ?? [],
    openQuestions: r.openQuestions ?? [],
  };
}

export class MemoryStore implements Store {
  async listCompanies(): Promise<Company[]> {
    await ensureSeed();
    return state()
      .results.map((r) => r.company)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getCompanyByDomain(domain: string): Promise<Company | null> {
    await ensureSeed();
    return state().results.find((r) => r.company.domain === domain)?.company ?? null;
  }

  async getAccountBundle(companyId: string): Promise<AccountBundle | null> {
    await ensureSeed();
    const r = state().results.find((x) => x.company.id === companyId);
    return r ? bundleOf(r) : null;
  }

  async getAccountBundleByDomain(domain: string): Promise<AccountBundle | null> {
    await ensureSeed();
    const r = state().results.find((x) => x.company.domain === domain);
    return r ? bundleOf(r) : null;
  }

  async saveResearchResult(result: ResearchResult): Promise<void> {
    await ensureSeed();
    const s = state();
    // Re-Research derselben Domain ersetzt den alten Stand.
    s.results = s.results.filter((r) => r.company.domain !== result.company.domain);
    s.results.push(result);
  }

  async listContacts(): Promise<Contact[]> {
    await ensureSeed();
    return state().results.flatMap((r) => r.contacts);
  }

  async listDrafts(status?: DraftStatus): Promise<OutreachDraft[]> {
    await ensureSeed();
    const all = state().results.flatMap((r) => r.drafts);
    return status ? all.filter((d) => d.status === status) : all;
  }

  async updateDraftStatus(draftId: string, status: DraftStatus): Promise<OutreachDraft | null> {
    await ensureSeed();
    for (const r of state().results) {
      const draft = r.drafts.find((d) => d.id === draftId);
      if (draft) {
        draft.status = status;
        draft.decidedAt = new Date().toISOString();
        return draft;
      }
    }
    return null;
  }

  async listTasks(): Promise<SalesTask[]> {
    await ensureSeed();
    const s = state();
    return [...s.results.flatMap((r) => r.tasks), ...s.extraTasks].sort((a, b) =>
      a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === "open" ? -1 : 1,
    );
  }

  async addTask(task: Omit<SalesTask, "id" | "createdAt" | "status">): Promise<SalesTask> {
    await ensureSeed();
    const created: SalesTask = {
      ...task,
      id: `task_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    state().extraTasks.push(created);
    return created;
  }

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<SalesTask | null> {
    await ensureSeed();
    for (const task of [...state().results.flatMap((r) => r.tasks), ...state().extraTasks]) {
      if (task.id === taskId) {
        task.status = status;
        return task;
      }
    }
    return null;
  }

  async listTriggers(): Promise<TriggerEvent[]> {
    await ensureSeed();
    return state()
      .results.flatMap((r) => r.triggers)
      .sort((a, b) => b.relevance - a.relevance);
  }

  async addXrayFeedback(feedback: Omit<XrayFeedback, "id" | "createdAt">): Promise<XrayFeedback> {
    await ensureSeed();
    const created: XrayFeedback = {
      ...feedback,
      id: `xf_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    state().xrayFeedback.push(created);
    return created;
  }

  async listXrayFeedback(companyId?: string): Promise<XrayFeedback[]> {
    await ensureSeed();
    const all = state().xrayFeedback;
    return companyId ? all.filter((f) => f.companyId === companyId) : [...all];
  }

  async listPlays(): Promise<Play[]> {
    await ensureSeed();
    return [...state().plays];
  }

  async addMemory(entry: Omit<MemoryEntry, "id" | "createdAt">): Promise<MemoryEntry> {
    await ensureSeed();
    const created: MemoryEntry = {
      ...entry,
      id: `mem_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    state().memory.push(created);
    return created;
  }

  async listMemory(companyId?: string): Promise<MemoryEntry[]> {
    await ensureSeed();
    const all = state().memory;
    return companyId ? all.filter((m) => m.companyId === companyId) : [...all];
  }

  async listSuppression(): Promise<SuppressionEntry[]> {
    await ensureSeed();
    return [...state().suppression].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async addSuppression(entry: {
    scope: SuppressionScope;
    value: string;
    reason: string;
    createdBy: string;
  }): Promise<SuppressionEntry> {
    await ensureSeed();
    const created: SuppressionEntry = {
      id: `sup_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
      createdAt: new Date().toISOString(),
      ...entry,
    };
    state().suppression.push(created);
    return created;
  }

  async removeSuppression(id: string): Promise<boolean> {
    await ensureSeed();
    const s = state();
    const before = s.suppression.length;
    s.suppression = s.suppression.filter((e) => e.id !== id);
    return s.suppression.length < before;
  }
}
