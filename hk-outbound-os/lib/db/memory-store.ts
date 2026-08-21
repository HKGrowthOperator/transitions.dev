import { MockResearchProvider } from "../research/mock-provider";
import { assembleResearchResult } from "../research/engine";
import type {
  Company,
  Contact,
  DraftStatus,
  OutreachDraft,
  ResearchResult,
  SalesTask,
  SuppressionEntry,
  SuppressionScope,
  TaskStatus,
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
  seeded: boolean;
}

const globalState = globalThis as unknown as { __hkOutboundDb?: DbState };

function state(): DbState {
  if (!globalState.__hkOutboundDb) {
    globalState.__hkOutboundDb = { results: [], suppression: [], seeded: false };
  }
  return globalState.__hkOutboundDb;
}

const SEED_DOMAINS = [
  "mueller-maschinenbau.de",
  "kummer-werkzeugbau.de",
  "schreinerei-brandt.de",
  "elektro-hoffmann-gmbh.de",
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
    return state()
      .results.flatMap((r) => r.tasks)
      .sort((a, b) => (a.status === b.status ? 0 : a.status === "open" ? -1 : 1));
  }

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<SalesTask | null> {
    await ensureSeed();
    for (const r of state().results) {
      const task = r.tasks.find((t) => t.id === taskId);
      if (task) {
        task.status = status;
        return task;
      }
    }
    return null;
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
