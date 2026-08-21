import Link from "next/link";
import { getStore } from "@/lib/db";
import { PriorityPill } from "@/components/ui/Pills";
import { SCORE_ACTION_THRESHOLD } from "@/lib/types";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  industrial: "Industrie",
  craft: "Handwerk",
  service: "Dienstleistung",
  unknown: "—",
};

export default async function AccountsPage() {
  const store = getStore();
  const companies = await store.listCompanies();
  const bundles = await Promise.all(companies.map(async (c) => (await store.getAccountBundle(c.id))!));
  const sorted = bundles.sort((a, b) => (b.score?.total ?? 0) - (a.score?.total ?? 0));

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Accounts</h1>
          <p className="page-sub">
            Alle recherchierten Unternehmen, sortiert nach HK Lead Score. Unter{" "}
            {SCORE_ACTION_THRESHOLD} Punkten: kein Outreach — beobachten oder verwerfen.
          </p>
        </div>
        <Link href="/research" className="btn primary">+ Domain recherchieren</Link>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="data">
          <thead>
            <tr>
              <th>Unternehmen</th>
              <th>Typ</th>
              <th>MA</th>
              <th>Top-Pain-Hypothese</th>
              <th style={{ textAlign: "right" }}>Score</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((b) => {
              const topPain = b.pains.find((p) => p.rank === 1);
              const total = b.score?.total ?? 0;
              return (
                <tr key={b.company.id}>
                  <td>
                    <Link href={`/accounts/${b.company.id}`}>
                      <strong>{b.company.name}</strong>
                    </Link>
                    <div className="faint mono">{b.company.domain}</div>
                  </td>
                  <td className="muted">{KIND_LABEL[b.company.kind]}</td>
                  <td className="muted">{b.company.employeeEstimate ?? "—"}</td>
                  <td className="muted" style={{ maxWidth: 320 }}>
                    {topPain ? (
                      <>
                        {topPain.hypothesis.slice(0, 90)}
                        {topPain.hypothesis.length > 90 ? "…" : ""}{" "}
                        <span className="mono" style={{ color: "var(--info)" }}>
                          {topPain.confidence}%
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color:
                          total >= 80
                            ? "var(--prio-a)"
                            : total >= SCORE_ACTION_THRESHOLD
                              ? "var(--prio-b)"
                              : "var(--prio-c)",
                      }}
                    >
                      {total}
                    </span>
                    <span className="faint">/100</span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {b.score ? <PriorityPill priority={b.score.priority} /> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sorted.length === 0 ? (
          <div className="empty">Noch keine Accounts — starte mit einer Domain unter Research.</div>
        ) : null}
      </div>
    </>
  );
}
