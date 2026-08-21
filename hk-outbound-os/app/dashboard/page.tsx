import Link from "next/link";
import { getStore } from "@/lib/db";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { PriorityPill } from "@/components/ui/Pills";
import { SCORE_ACTION_THRESHOLD } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const store = getStore();
  const companies = await store.listCompanies();
  const drafts = await store.listDrafts();
  const tasks = await store.listTasks();
  const suppression = await store.listSuppression();

  const bundles = await Promise.all(
    companies.map(async (c) => (await store.getAccountBundle(c.id))!),
  );

  const actionable = bundles.filter((b) => (b.score?.total ?? 0) >= SCORE_ACTION_THRESHOLD);
  const prioA = bundles.filter((b) => b.score?.priority === "A");
  const pendingDrafts = drafts.filter((d) => d.status === "draft");
  const openTasks = tasks.filter((t) => t.status === "open");

  const top = [...bundles].sort((a, b) => (b.score?.total ?? 0) - (a.score?.total ?? 0)).slice(0, 5);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-sub">
            Zentraler Intelligence Layer: recherchierte Accounts, Priorisierung und offene
            Entscheidungen — LinkedIn, Instagram und E-Mail sind nur Ausgänge dieses Systems.
          </p>
        </div>
        <Link href="/research" className="btn primary">
          + Domain recherchieren
        </Link>
      </div>

      <div className="grid-kpi">
        <div className="card">
          <div className="kpi-value">{companies.length}</div>
          <div className="kpi-label">Accounts recherchiert</div>
        </div>
        <div className="card">
          <div className="kpi-value">{actionable.length}</div>
          <div className="kpi-label">Über Schwelle ({SCORE_ACTION_THRESHOLD}+ Punkte)</div>
        </div>
        <div className="card">
          <div className="kpi-value">{prioA.length}</div>
          <div className="kpi-label">Prio A (80+)</div>
        </div>
        <div className="card">
          <div className="kpi-value">{pendingDrafts.length}</div>
          <div className="kpi-label">Entwürfe warten auf Freigabe</div>
        </div>
        <div className="card">
          <div className="kpi-value">{openTasks.length}</div>
          <div className="kpi-label">Offene Sales Tasks</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-title">Top-Accounts nach HK Lead Score</div>
          <table className="data">
            <tbody>
              {top.map((b) => (
                <tr key={b.company.id}>
                  <td style={{ width: 56 }}>
                    <ScoreRing value={b.score?.total ?? 0} size={44} />
                  </td>
                  <td>
                    <Link href={`/accounts/${b.company.id}`}>
                      <strong>{b.company.name}</strong>
                    </Link>
                    <div className="faint mono">{b.company.domain}</div>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {b.score ? <PriorityPill priority={b.score.priority} /> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="stack">
          <div className="card">
            <div className="card-title">Nächste Schritte</div>
            <ol className="steps">
              <li>Entwürfe in <Link href="/outreach"><u>Outreach</u></Link> reviewen — nichts geht ohne Freigabe raus.</li>
              <li>Offene <Link href="/tasks"><u>Tasks</u></Link> abarbeiten (Calls, Follow-ups, Reviews).</li>
              <li>Neue Domains über <Link href="/research"><u>Research</u></Link> in die Pipeline geben.</li>
            </ol>
          </div>
          <div className="card">
            <div className="card-title">Compliance-Status</div>
            <p className="muted">
              {suppression.length} aktive Suppression-Einträge (kanalübergreifend).
              E-Mail-Versand ist technisch gesperrt, solange keine Rechtsgrundlage
              nach § 7 UWG hinterlegt ist.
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
