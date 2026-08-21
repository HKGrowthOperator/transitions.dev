import type { AccountBundle } from "../db/store";
import type { LifecycleState, SuppressionEntry, XrayFeedback } from "../types";
import { SCORE_ACTION_THRESHOLD, WHY_NOW_RELEVANCE_THRESHOLD } from "../types";
import { checkSuppression } from "../compliance/suppression";

/**
 * Lifecycle State Machine.
 *
 *   DISCOVERED → RESEARCHED → QUALIFIED-Pfad:
 *     WATCHING (kein Why-now) → TRIGGERED → OUTREACH READY → CONTACTED
 *     → ENGAGED → MEETING → QUALIFIED OPPORTUNITY → PROPOSAL → CLOSED WON
 *   Seitenzustände: DISQUALIFIED · NOT NOW · NO RESPONSE · SUPPRESSED · CLOSED LOST
 *
 * In V1 wird der Zustand deterministisch aus den vorhandenen Daten ABGELEITET
 * (kein manuell gepflegtes Statusfeld, das veraltet). Ein Account mit
 * FIT 94 / TIMING 31 landet automatisch auf WATCHING; kommt drei Monate
 * später ein Signal (TIMING 31 → 83), wechselt er von selbst auf TRIGGERED
 * und erscheint beim Vertrieb. Ab V2 (Meetings, Opportunities) kommen
 * explizite Übergänge mit Persistenz dazu — die Zustände sind dafür bereits
 * vollständig definiert (siehe database/schema.sql: account_states).
 */

export function deriveLifecycle(
  bundle: AccountBundle,
  suppression: SuppressionEntry[],
  feedback: XrayFeedback[],
): LifecycleState {
  const { company, score, triggers, drafts } = bundle;

  const sup = checkSuppression(suppression, {
    companyId: company.id,
    domains: [company.domain],
  });
  if (sup.suppressed) return "suppressed";

  if (company.researchStatus !== "done") return "discovered";
  if (!score) return "researched";
  if (score.total < SCORE_ACTION_THRESHOLD) return "disqualified";

  const engaged = feedback.some((f) => f.companyId === company.id);
  const contacted = drafts.some((d) => d.status === "sent_manually");
  const hasWhyNow = triggers.some((t) => t.relevance >= WHY_NOW_RELEVANCE_THRESHOLD);
  const hasPendingDrafts = drafts.some((d) => d.status === "draft" || d.status === "approved");

  // V2 erweitert hier um meeting / qualified_opportunity / proposal / closed_*.
  if (engaged) return "engaged";
  if (contacted) return "contacted";
  if (!hasWhyNow) return "watching";
  if (hasPendingDrafts) return "outreach_ready";
  return "triggered";
}

export const LIFECYCLE_META: Record<LifecycleState, { label: string; cls: string }> = {
  discovered: { label: "Discovered", cls: "" },
  researched: { label: "Researched", cls: "" },
  disqualified: { label: "Disqualified", cls: "bad" },
  watching: { label: "Watching", cls: "" },
  triggered: { label: "Triggered", cls: "warn" },
  outreach_ready: { label: "Outreach Ready", cls: "warn" },
  contacted: { label: "Contacted", cls: "info" },
  engaged: { label: "Engaged", cls: "good" },
  meeting: { label: "Meeting", cls: "good" },
  qualified_opportunity: { label: "Qualified Opportunity", cls: "good" },
  proposal: { label: "Proposal", cls: "good" },
  closed_won: { label: "Closed Won", cls: "good" },
  closed_lost: { label: "Closed Lost", cls: "bad" },
  not_now: { label: "Not Now", cls: "" },
  suppressed: { label: "Suppressed", cls: "bad" },
};
