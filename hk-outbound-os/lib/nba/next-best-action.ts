import type { AccountBundle } from "../db/store";
import type { LifecycleState, SalesTask, SuppressionEntry, XrayFeedback } from "../types";
import { deriveLifecycle } from "../state/machine";

/**
 * Next-Best-Action Engine.
 *
 * Der Vertrieb öffnet morgens nicht „meine 150 Tasks“, sondern die wenigen
 * Aktionen mit der höchsten Umsatzwahrscheinlichkeit — jede mit Grund.
 * Priorität ist deterministisch:
 *
 *   +100  positive Reaktion wartet (SLA! Eine kaufbereite Antwort darf
 *         keine sechs Stunden liegen)
 *   +Opportunity-Score  je Account
 *   +Timing-Bonus       Trigger frisch
 *   Abzug               Account gesperrt / disqualifiziert → gar nicht listen
 */

export interface NextBestAction {
  companyId: string;
  companyName: string;
  action: string; // z. B. "CALL", "REPLY NOW", "REVIEW DRAFTS"
  who: string | null;
  reason: string; // Warum heute?
  priority: number;
  sla: string | null; // z. B. "< 30 min"
  lifecycle: LifecycleState;
}

export function computeNextBestActions(
  bundles: AccountBundle[],
  suppression: SuppressionEntry[],
  feedback: XrayFeedback[],
  tasks: SalesTask[],
): NextBestAction[] {
  const actions: NextBestAction[] = [];

  for (const bundle of bundles) {
    const { company, opportunity, triggers, drafts, contacts } = bundle;
    const lifecycle = deriveLifecycle(bundle, suppression, feedback);
    if (lifecycle === "suppressed" || lifecycle === "disqualified") continue;

    const opp = opportunity?.total ?? 0;
    const primary = contacts.find((c) => c.painInfluence === "very_high") ??
      contacts.find((c) => c.isDecisionMaker) ?? contacts[0] ?? null;

    // 1. Positive Reaktion wartet → höchste Priorität, SLA < 30 min
    const openFeedbackTask = tasks.find(
      (t) => t.companyId === company.id && t.status === "open" && t.title.startsWith("X-Ray-Antwort"),
    );
    if (openFeedbackTask) {
      actions.push({
        companyId: company.id,
        companyName: company.name,
        action: "REPLY NOW",
        who: primary?.name ?? null,
        reason: "Reaktion auf das Process X-Ray wartet — persönlich zurückmelden, kein Pitch.",
        priority: 100 + opp,
        sla: "< 30 min",
        lifecycle,
      });
      continue;
    }

    // 2. Entwürfe warten auf Review bei freigeschaltetem Account
    if (lifecycle === "outreach_ready") {
      const freshestTrigger = [...triggers].sort((a, b) => b.relevance - a.relevance)[0];
      actions.push({
        companyId: company.id,
        companyName: company.name,
        action: drafts.some((d) => d.status === "approved") ? "SEND (MANUELL)" : "REVIEW DRAFTS",
        who: primary?.name ?? null,
        reason: freshestTrigger
          ? `Why now: ${freshestTrigger.title} (Relevanz ${freshestTrigger.relevance}).`
          : "Account freigeschaltet.",
        priority: opp + Math.round((freshestTrigger?.relevance ?? 0) / 5),
        sla: null,
        lifecycle,
      });
      continue;
    }

    // 3. Kontaktiert, keine Reaktion → beobachten (kein stumpfer Follow-up-Automatismus)
    if (lifecycle === "contacted") {
      actions.push({
        companyId: company.id,
        companyName: company.name,
        action: "WATCH REPLY",
        who: primary?.name ?? null,
        reason: "Kontaktiert — auf Reaktion oder neues Signal warten, nicht nachfassen ohne Anlass.",
        priority: Math.round(opp * 0.5),
        sla: null,
        lifecycle,
      });
      continue;
    }

    // 4. Watching: nichts tun — das Radar meldet sich. Bewusst KEINE Aktion.
  }

  return actions.sort((a, b) => b.priority - a.priority);
}
