import Link from "next/link";
import { getStore } from "@/lib/db";
import { triggerById, TRIGGER_CATALOG } from "@/lib/triggers/catalog";
import { WHY_NOW_RELEVANCE_THRESHOLD } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TriggersPage() {
  const store = getStore();
  const triggers = await store.listTriggers();
  const companies = await store.listCompanies();
  const nameOf = (id: string) => companies.find((c) => c.id === id)?.name ?? "—";

  const withoutWhyNow = companies.filter(
    (c) => !triggers.some((t) => t.companyId === c.id && t.relevance >= WHY_NOW_RELEVANCE_THRESHOLD),
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Trigger Radar</h1>
          <p className="page-sub">
            Outreach nur bei einem Why-now: Gute ICPs ohne Trigger werden nicht angeschrieben,
            sondern beobachtet. Erst ein echtes Ereignis (Relevanz ≥ {WHY_NOW_RELEVANCE_THRESHOLD})
            schaltet den Account frei.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-title">Trigger detected ({triggers.length})</div>
        {triggers.map((t) => {
          const cat = triggerById(t.triggerId);
          const active = t.relevance >= WHY_NOW_RELEVANCE_THRESHOLD;
          return (
            <div className="draft" key={t.id}>
              <div className="draft-head">
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className={`pill ${active ? "good" : ""}`}>{cat.label}</span>
                  <Link href={`/accounts/${t.companyId}`}>
                    <strong>{nameOf(t.companyId)}</strong>
                  </Link>
                </div>
                <span className="mono" style={{ color: active ? "var(--good)" : "var(--ink-faint)" }}>
                  Relevanz {t.relevance}
                </span>
              </div>
              <div className="draft-meta">
                <div><b>Signal</b> {t.title}</div>
                <div><b>Detail</b> {t.detail}</div>
                <div><b>Quelle</b> <span className="mono">{t.source.ref}</span></div>
              </div>
              <div className="note">
                <b>HK Angle:</b> {t.angle}
              </div>
            </div>
          );
        })}
        {triggers.length === 0 ? <div className="empty">Keine Trigger erkannt.</div> : null}
      </section>

      <section className="card">
        <div className="card-title">Auf Beobachtung — kein Why-now ({withoutWhyNow.length})</div>
        <table className="data">
          <tbody>
            {withoutWhyNow.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/accounts/${c.id}`}><strong>{c.name}</strong></Link>
                  <div className="faint mono">{c.domain}</div>
                </td>
                <td style={{ textAlign: "right" }}>
                  <span className="pill">Warten auf Trigger</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {withoutWhyNow.length === 0 ? <div className="empty">Alle Accounts haben ein Why-now.</div> : null}
      </section>

      <section className="card">
        <div className="card-title">Trigger-Katalog ({TRIGGER_CATALOG.length})</div>
        <table className="data">
          <thead>
            <tr>
              <th>Trigger</th>
              <th>Erkennung</th>
              <th>Warum relevant</th>
              <th style={{ textAlign: "right" }}>Basis-Relevanz</th>
            </tr>
          </thead>
          <tbody>
            {TRIGGER_CATALOG.map((t) => (
              <tr key={t.id}>
                <td><strong>{t.label}</strong></td>
                <td className="muted">{t.detection}</td>
                <td className="muted">{t.relevanceHint}</td>
                <td className="mono" style={{ textAlign: "right" }}>{t.baseRelevance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
