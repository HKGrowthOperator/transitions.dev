import { assembleScore } from "../scoring/icp";
import { normalizeDomain } from "../compliance/suppression";
import type {
  AccountFact,
  Company,
  Contact,
  OutreachDraft,
  PainHypothesis,
  ResearchResult,
  ResearchSignal,
  SalesTask,
  TriggerEvent,
} from "../types";
import { WHY_NOW_RELEVANCE_THRESHOLD } from "../types";
import { computeOpportunity } from "../scoring/opportunity";
import type { RawResearch, ResearchProvider } from "./provider";
import { MockResearchProvider } from "./mock-provider";
import { ClaudeResearchProvider } from "./claude-provider";

/**
 * Research-Pipeline: Domain → fertiger Sales Case.
 *
 *   Domain
 *     → Provider (Mock oder Claude) liefert RawResearch
 *     → deterministische Assemblierung: IDs, Score-Aggregation,
 *       Pain-Ranking (Top 3), Tasks
 *     → ResearchResult (wird vom Aufrufer in den Store geschrieben)
 *
 * Alles, was reproduzierbar sein muss (Scoring-Mathematik, Ranking,
 * Schwellen), passiert HIER — nicht im LLM.
 */

let counter = 0;
function id(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}`;
}

export function pickProvider(): ResearchProvider {
  const key = process.env.ANTHROPIC_API_KEY;
  if (key && key.trim().length > 0) return new ClaudeResearchProvider(key);
  return new MockResearchProvider();
}

export function assembleResearchResult(domainInput: string, raw: RawResearch): ResearchResult {
  const domain = normalizeDomain(domainInput);
  const now = new Date().toISOString();
  const companyId = id("co");

  const company: Company = {
    id: companyId,
    domain,
    name: raw.profile.name,
    kind: raw.profile.kind,
    businessModel: raw.profile.businessModel,
    employeeEstimate: raw.profile.employeeEstimate,
    locations: raw.profile.locations,
    city: raw.profile.city,
    summary: raw.profile.summary,
    knownSystems: raw.profile.knownSystems,
    socialChannels: raw.profile.socialChannels,
    researchStatus: "done",
    researchedAt: now,
    createdAt: now,
  };

  const signals: ResearchSignal[] = raw.signals.map((s) => ({
    id: id("sig"),
    companyId,
    type: s.type,
    title: s.title,
    detail: s.detail,
    source: s.source,
  }));

  const score = assembleScore(companyId, raw.dimensions);

  // Top 3 Pain-Hypothesen nach Confidence — Rest wird verworfen, damit der
  // Vertrieb eine klare Priorisierung sieht statt einer Problemliste.
  const pains: PainHypothesis[] = [...raw.painCandidates]
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3)
    .map((p, i) => ({
      id: id("pain"),
      companyId,
      catalogId: p.catalogId,
      hypothesis: p.hypothesis,
      evidence: p.evidence,
      confidence: Math.round(Math.min(100, Math.max(0, p.confidence))),
      source: p.source,
      rank: i + 1,
    }));

  const contacts: Contact[] = raw.contacts.map((c) => ({
    id: id("ct"),
    companyId,
    name: c.name,
    role: c.role,
    persona: c.persona,
    isDecisionMaker: c.isDecisionMaker,
    decisionPower: c.decisionPower,
    painInfluence: c.painInfluence,
    caresAbout: c.caresAbout,
    insightQuestion: c.insightQuestion,
    channels: c.channels,
    // E-Mail-Status startet IMMER auf "unknown" — Freigabe nur über das Gate.
    emailStatus: "unknown",
    emailLegalBasis: null,
    email: c.email,
    source: c.source,
  }));

  const facts: AccountFact[] = (raw.facts ?? []).map((f) => ({
    id: id("fact"),
    companyId,
    label: f.label,
    value: f.value,
    kind: f.kind,
    confidence: Math.round(Math.min(100, Math.max(0, f.confidence))),
    source: f.source,
  }));

  const primaryContact = contacts.find((c) => c.isDecisionMaker) ?? contacts[0] ?? null;

  const triggers: TriggerEvent[] = (raw.triggers ?? []).map((t) => ({
    id: id("trg"),
    companyId,
    triggerId: t.triggerId,
    title: t.title,
    detail: t.detail,
    detectedAt: t.detectedAt,
    relevance: Math.round(Math.min(100, Math.max(0, t.relevance))),
    angle: t.angle,
    source: t.source,
  }));

  const hasWhyNow = triggers.some((t) => t.relevance >= WHY_NOW_RELEVANCE_THRESHOLD);

  const opportunity = computeOpportunity({ companyId, score, pains, triggers, contacts });

  const drafts: OutreachDraft[] = raw.drafts.map((d) => ({
    id: id("dr"),
    companyId,
    contactId: primaryContact?.id ?? null,
    channel: d.channel,
    whyNow: d.whyNow,
    painRef: d.painRef,
    recommendedAction: d.recommendedAction,
    message: d.message,
    status: "draft",
    createdAt: now,
    decidedAt: null,
  }));

  const tasks: SalesTask[] = [
    {
      id: id("task"),
      companyId,
      contactId: primaryContact?.id ?? null,
      title: `Sales Case prüfen: ${company.name}`,
      detail:
        score.total < 65
          ? `Score ${score.total}/100 — unter Schwelle 65. Kein Outreach; nur beobachten oder verwerfen.`
          : hasWhyNow
            ? `Score ${score.total}/100 (Prio ${score.priority}), Why-now vorhanden: ${triggers[0]?.title}. Entwürfe reviewen, Kanalplan starten: ${raw.channelPlan.archetype}.`
            : `Score ${score.total}/100 — aber KEIN Why-now-Trigger. Auf Trigger Radar lassen, nicht anschreiben.`,
      dueAt: null,
      status: "open",
      createdAt: now,
    },
  ];

  return {
    company,
    signals,
    score,
    pains,
    contacts,
    angle: { companyId, ...raw.angle },
    channelPlan: { companyId, ...raw.channelPlan },
    drafts,
    tasks,
    triggers,
    opportunity,
    facts,
    openQuestions: raw.openQuestions ?? [],
  };
}

/** Outreach ist nur freigeschaltet mit Score ≥ 65 UND mindestens einem Why-now-Trigger. */
export function outreachUnlocked(result: Pick<ResearchResult, "score" | "triggers">): {
  unlocked: boolean;
  reason: string | null;
} {
  if (result.score.total < 65) {
    return { unlocked: false, reason: `Score ${result.score.total} unter Schwelle 65` };
  }
  const hasWhyNow = result.triggers.some((t) => t.relevance >= WHY_NOW_RELEVANCE_THRESHOLD);
  if (!hasWhyNow) {
    return { unlocked: false, reason: "Kein Why-now-Trigger — Account bleibt auf dem Trigger Radar" };
  }
  return { unlocked: true, reason: null };
}

export async function runResearch(domainInput: string, provider?: ResearchProvider): Promise<ResearchResult> {
  const p = provider ?? pickProvider();
  const raw = await p.research(normalizeDomain(domainInput));
  return assembleResearchResult(domainInput, raw);
}
