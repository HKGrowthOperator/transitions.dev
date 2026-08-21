import type { AccountBundle } from "../db/store";
import type {
  AccountFact,
  LifecycleState,
  MemoryEntry,
  OpenQuestion,
  SuppressionEntry,
  XrayFeedback,
} from "../types";
import { deriveLifecycle, LIFECYCLE_META } from "../state/machine";
import { painById } from "../pain-engine/catalog";
import { triggerById } from "../triggers/catalog";

/**
 * ACCOUNT BRAIN — das Herzstück.
 *
 * Jedes Unternehmen hat genau ein dauerhaftes Brain. Claude (und jede andere
 * Engine) arbeitet nie direkt mit zehn Tabellen, sondern stellt immer dieselbe
 * Frage: „Was wissen wir aktuell über diesen Account?“ — und bekommt dieses
 * Objekt. `brainToPrompt()` erzeugt daraus die kanonische Text-Repräsentation
 * für LLM-Aufrufe (Personalisierung, QA, Meeting Prep, Discovery).
 *
 * Die drei Wissensebenen bleiben strikt getrennt:
 *   VERIFIED FACTS   belegte Fakten (Quelle, Confidence)
 *   HYPOTHESES       Vermutungen (Evidenz, Confidence)
 *   OPEN QUESTIONS   was Discovery noch klären muss
 * plus MEMORY: bestätigte/abgelehnte Annahmen, Do-not-claim, Timing, Zusagen.
 */

export interface AccountBrain {
  companyId: string;
  companyName: string;
  domain: string;
  lifecycle: LifecycleState;
  lifecycleLabel: string;
  opportunity: { fit: number; pain: number; timing: number; contactability: number; total: number } | null;
  verifiedFacts: AccountFact[];
  estimates: AccountFact[];
  signals: { title: string; detail: string; sourceRef: string }[];
  whyNow: { title: string; relevance: number; angle: string; triggerLabel: string }[];
  hypotheses: { label: string; hypothesis: string; evidence: string; confidence: number }[];
  openQuestions: OpenQuestion[];
  buyingCommittee: {
    name: string;
    role: string;
    persona: string;
    decisionPower: string;
    painInfluence: string;
    caresAbout: string[];
    insightQuestion: string;
  }[];
  memory: MemoryEntry[];
  doNotClaim: string[];
  rejectedAssumptions: string[];
  lastActivity: { when: string; what: string }[];
}

export function buildAccountBrain(
  bundle: AccountBundle,
  suppression: SuppressionEntry[],
  feedback: XrayFeedback[],
  memory: MemoryEntry[],
): AccountBrain {
  const lifecycle = deriveLifecycle(bundle, suppression, feedback);
  const accountMemory = memory.filter((m) => m.companyId === bundle.company.id);

  const lastActivity = [
    ...bundle.drafts
      .filter((d) => d.decidedAt)
      .map((d) => ({
        when: d.decidedAt as string,
        what: `${d.channel}-Entwurf ${d.status === "sent_manually" ? "manuell versendet" : d.status === "approved" ? "freigegeben" : "verworfen"}`,
      })),
    ...feedback
      .filter((f) => f.companyId === bundle.company.id)
      .map((f) => ({
        when: f.createdAt,
        what: `X-Ray-Feedback: ${f.choice === "none" ? "Modell abgelehnt" : `${painById(f.choice).label} — ${f.verdict}`}`,
      })),
  ]
    .sort((a, b) => b.when.localeCompare(a.when))
    .slice(0, 6);

  return {
    companyId: bundle.company.id,
    companyName: bundle.company.name,
    domain: bundle.company.domain,
    lifecycle,
    lifecycleLabel: LIFECYCLE_META[lifecycle].label,
    opportunity: bundle.opportunity
      ? {
          fit: bundle.opportunity.fit,
          pain: bundle.opportunity.pain,
          timing: bundle.opportunity.timing,
          contactability: bundle.opportunity.contactability,
          total: bundle.opportunity.total,
        }
      : null,
    verifiedFacts: bundle.facts.filter((f) => f.kind === "verified"),
    estimates: bundle.facts.filter((f) => f.kind === "estimate"),
    signals: bundle.signals.map((s) => ({ title: s.title, detail: s.detail, sourceRef: s.source.ref })),
    whyNow: bundle.triggers.map((t) => ({
      title: t.title,
      relevance: t.relevance,
      angle: t.angle,
      triggerLabel: triggerById(t.triggerId).label,
    })),
    hypotheses: bundle.pains.map((p) => ({
      label: painById(p.catalogId).label,
      hypothesis: p.hypothesis,
      evidence: p.evidence,
      confidence: p.confidence,
    })),
    openQuestions: bundle.openQuestions,
    buyingCommittee: bundle.contacts.map((c) => ({
      name: c.name,
      role: c.role,
      persona: c.persona,
      decisionPower: c.decisionPower,
      painInfluence: c.painInfluence,
      caresAbout: c.caresAbout,
      insightQuestion: c.insightQuestion,
    })),
    memory: accountMemory,
    doNotClaim: accountMemory.filter((m) => m.kind === "do_not_claim").map((m) => m.text),
    rejectedAssumptions: accountMemory
      .filter((m) => m.kind === "assumption_rejected")
      .map((m) => m.text),
    lastActivity,
  };
}

/** Kanonische Text-Repräsentation für jeden LLM-Aufruf, der den Account betrifft. */
export function brainToPrompt(brain: AccountBrain): string {
  const lines: string[] = [
    `ACCOUNT BRAIN — ${brain.companyName} (${brain.domain})`,
    `Lifecycle: ${brain.lifecycleLabel}`,
  ];
  if (brain.opportunity) {
    lines.push(
      `Opportunity ${brain.opportunity.total}/100 (Fit ${brain.opportunity.fit} · Pain ${brain.opportunity.pain} · Timing ${brain.opportunity.timing} · Contactability ${brain.opportunity.contactability})`,
    );
  }
  lines.push("\nVERIFIED FACTS (belegt — dürfen verwendet werden):");
  for (const f of brain.verifiedFacts) lines.push(`- ${f.label}: ${f.value} [${f.source.ref}, ${f.confidence}%]`);
  lines.push("\nESTIMATES (Schätzungen — nur mit Vorsicht formulieren):");
  for (const f of brain.estimates) lines.push(`- ${f.label}: ${f.value} [${f.source.ref}, ${f.confidence}%]`);
  lines.push("\nWHY NOW:");
  for (const t of brain.whyNow) lines.push(`- ${t.title} (Relevanz ${t.relevance}) → ${t.angle}`);
  lines.push("\nPAIN-HYPOTHESEN (NIE als Fakt formulieren):");
  for (const h of brain.hypotheses) lines.push(`- ${h.label} (${h.confidence}%): ${h.hypothesis} | Evidenz: ${h.evidence}`);
  lines.push("\nOFFENE FRAGEN (Discovery):");
  for (const q of brain.openQuestions) lines.push(`- ${q.label} — ${q.why}`);
  lines.push("\nBUYING COMMITTEE:");
  for (const c of brain.buyingCommittee)
    lines.push(`- ${c.name}, ${c.role} [${c.persona}] · Entscheidung: ${c.decisionPower} · Pain: ${c.painInfluence} · interessiert: ${c.caresAbout.join(", ")}`);
  if (brain.doNotClaim.length) {
    lines.push("\nDO NOT CLAIM (niemals behaupten):");
    for (const d of brain.doNotClaim) lines.push(`- ${d}`);
  }
  if (brain.rejectedAssumptions.length) {
    lines.push("\nABGELEHNTE ANNAHMEN (nicht wiederholen):");
    for (const r of brain.rejectedAssumptions) lines.push(`- ${r}`);
  }
  if (brain.memory.length) {
    lines.push("\nMEMORY:");
    for (const m of brain.memory) lines.push(`- [${m.kind}] ${m.text}`);
  }
  if (brain.lastActivity.length) {
    lines.push("\nLETZTE AKTIVITÄT:");
    for (const a of brain.lastActivity) lines.push(`- ${a.when.slice(0, 10)}: ${a.what}`);
  }
  return lines.join("\n");
}
