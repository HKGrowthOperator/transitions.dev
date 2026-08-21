import Link from "next/link";
import { getStore } from "@/lib/db";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { PriorityPill } from "@/components/ui/Pills";
import { computeNextBestActions } from "@/lib/nba/next-best-action";
import { deriveLifecycle, LIFECYCLE_META } from "@/lib/state/machine";
import { SCORE_ACTION_THRESHOLD, PRODUCT_RULE } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const store = getStore();
  const companies = await store.listCompanies();
  const drafts = await store.listDrafts();
  const tasks = await store.listTasks();
  const suppression = await store.listSuppression();
  const feedback = await store.listXrayFeedback();
  const triggers = await store.listTriggers();

  const bundles = await Promise.all(
    companies.map(async (c) => (await store.getAccountBundle(c.id))!),
  );

  const actions = computeNextBestActions(bundles, suppression, feedback, tasks);
  const topActions = actions.slice(0, 6);

  const prioA = bundles.filter((b) => b.score?.priority === "A");
  const pendingDrafts = drafts.filter((d) => d.status === "draft");
  const openTasks = tasks.filter((t) => t.status === "open");
  const slaActions = actions.filter((a) => a.sla);

  // Needs Attention: was liegen bleibt, kostet Umsatz.
  const needsAttention: { label: string; detail: string; href: string; cls: string }[] = [];
  for (const a of slaActions) {
    needsAttention.push({
      label: "Positive Reaktion unbeantwortet",
      detail: `${a.companyName} — SLA ${a.sla}. Eine kaufbereite Antwort darf keine sechs Stunden liegen.`,
      href: `/accounts/${a.companyId}`,
      cls: "bad",
    });
  }
  for (const b of bundles) {
    const lc = deriveLifecycle(b, suppression, feedback);
    if (lc === "watching" && (b.opportunity?.fit ?? 0) >= 80) {
      needsAttention.push({
        label: "Starker Fit wartet auf Trigger",
        detail: `${b.company.name} — Fit ${b.opportunity?.fit}, Timing ${b.opportunity?.timing}. Radar überwacht.`,
        href: `/accounts/${b.company.id}`,
        cls: "warn",
      });
    }
  }

  const top = [...bundles]
    .sort((a, b) => (b.opportunity?.total ?? 0) - (a.opportunity?.total ?? 0))
    .slice(0, 5);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">
            {new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}
          </h1>
          <p className="page-sub">{PRODUCT_RULE}</p>
        </div>
        <Link href="/research" className="btn primary">
          + Domain recherchieren
        </Link>
      </div>

      <div className="grid-kpi">
        <div className="card">
          <div className="kpi-value">{topActions.length}</div>
          <div className="kpi-label">Aktionen, die sich heute lohnen</div>
        </div>
        <div className="card">
          <div className="kpi-value" style={{ color: slaActions.length ? "var(--bad)" : undefined }}>
            {slaActions.length}
          </div>
          <div className="kpi-label">High-Intent-Antworten (SLA!)</div>
        </div>
        <div className="card">
          <div className="kpi-value">{triggers.length}</div>
          <div className="kpi-label">Aktive Buying Signals</div>
        </div>
        <div className="card">
          <div className="kpi-value">{prioA.length}</div>
          <div className="kpi-label">Prio-A-Accounts</div>
        </div>
        <div className="card">
          <div className="kpi-value">{pendingDrafts.length}</div>
          <div className="kpi-label">Entwürfe in QA/Freigabe</div>
        </div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Today — Next Best Actions</div>
        {topActions.length === 0 ? (
          <div className="empty">Nichts zu tun — das Radar meldet sich, wenn etwas passiert.</div>
        ) : (
          topActions.map((a, i) => (
            <div
              key={a.companyId + a.action}
              style={{ display: "flex", gap: 14, padding: "12px 0", borderBottom: "1px solid var(--border)", alignItems: "center", flexWrap: "wrap" }}
            >
              <span className="mono faint" style={{ width: 24 }}>#{i + 1}</span>
              <span className={`pill ${a.sla ? "bad" : a.action === "REVIEW DRAFTS" || a.action === "SEND (MANUELL)" ? "warn" : ""}`}>
                {a.action}
              </span>
              <div style={{ flex: 1, minWidth: 220 }}>
                <Link href={`/accounts/${a.companyId}`}>
                  <strong>{a.companyName}</strong>
                </Link>
                {a.who ? <span className="muted"> · {a.who}</span> : null}
                <div className="muted" style={{ fontSize: 13 }}>{a.reason}</div>
              </div>
              <span className="mono" style={{ color: "var(--accent)" }}>P {a.priority}</span>
              {a.sla ? <span className="pill bad">⚠ {a.sla}</span> : null}
              <Link href={`/accounts/${a.companyId}`} className="btn">
                Open Account
              </Link>
            </div>
          ))
        )}
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-title">Top-Accounts nach Opportunity Score</div>
          <table className="data">
            <tbody>
              {top.map((b) => {
                const lc = deriveLifecycle(b, suppression, feedback);
                return (
                  <tr key={b.company.id}>
                    <td style={{ width: 56 }}>
                      <ScoreRing value={b.opportunity?.total ?? 0} size={44} />
                    </td>
                    <td>
                      <Link href={`/accounts/${b.company.id}`}>
                        <strong>{b.company.name}</strong>
                      </Link>
                      <div className="faint mono" style={{ fontSize: 11 }}>
                        Fit {b.opportunity?.fit} · Pain {b.opportunity?.pain} · Timing {b.opportunity?.timing} · Contact {b.opportunity?.contactability}
                      </div>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <span className={`pill ${LIFECYCLE_META[lc].cls}`}>{LIFECYCLE_META[lc].label}</span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {b.score ? <PriorityPill priority={b.score.priority} /> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="stack">
          <div className="card">
            <div className="card-title">Needs Attention</div>
            {needsAttention.length === 0 ? (
              <p className="faint">Nichts Kritisches offen.</p>
            ) : (
              needsAttention.slice(0, 5).map((n) => (
                <div key={n.label + n.detail} style={{ padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                  <Link href={n.href}>
                    <span className={`pill ${n.cls}`}>{n.label}</span>
                  </Link>
                  <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{n.detail}</div>
                </div>
              ))
            )}
          </div>
          <div className="card">
            <div className="card-title">Compliance-Status</div>
            <p className="muted">
              {suppression.length} aktive Suppression-Einträge (kanalübergreifend, ohne Override).
              E-Mail-Versand bleibt technisch gesperrt ohne Rechtsgrundlage nach § 7 UWG.
              Score-Schwelle {SCORE_ACTION_THRESHOLD} + Why-now-Pflicht: {openTasks.length} offene Tasks.
            </p>
            <p style={{ marginTop: 8 }}>
              <Link href="/suppression" className="btn">Suppression verwalten</Link>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
