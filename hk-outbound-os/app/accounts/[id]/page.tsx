import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/db";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { ChannelPill, EmailStatusPill, PriorityPill } from "@/components/ui/Pills";
import { PainList } from "@/components/accounts/PainList";
import { DraftActions } from "@/components/outreach/DraftActions";
import { DIMENSION_LABELS } from "@/lib/scoring/icp";
import { emailSendEnabled } from "@/lib/compliance/email-gate";
import { SCORE_ACTION_THRESHOLD } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AccountDetailPage(ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const store = getStore();
  const bundle = await store.getAccountBundle(id);
  if (!bundle) notFound();

  const { company, score, signals, pains, contacts, angle, channelPlan, drafts } = bundle;
  const suppression = await store.listSuppression();
  const actionable = (score?.total ?? 0) >= SCORE_ACTION_THRESHOLD;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="faint mono" style={{ marginBottom: 4 }}>
            <Link href="/accounts">Accounts</Link> / {company.domain}
          </div>
          <h1 className="page-title">{company.name}</h1>
          <p className="page-sub">{company.summary}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            {score ? <PriorityPill priority={score.priority} /> : null}
            <span className="pill">{company.city ?? "Standort unbekannt"}</span>
            <span className="pill">{company.employeeEstimate ?? "?"} Mitarbeiter (geschätzt)</span>
            {!actionable ? <span className="pill bad">Unter Schwelle — kein Outreach</span> : null}
          </div>
        </div>
        <ScoreRing value={score?.total ?? 0} size={92} />
      </div>

      <div className="grid-2">
        {/* Linke Spalte: Warum diese Firma */}
        <div className="stack">
          <section className="card">
            <div className="card-title">Why this company</div>
            <table className="data">
              <tbody>
                {signals.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.title}</strong>
                      <div className="muted" style={{ fontSize: 13 }}>{s.detail}</div>
                      <div className="pain-source">
                        Quelle: {s.source.ref}
                        {s.source.excerpt ? ` — ${s.source.excerpt}` : ""}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card">
            <div className="card-title">Likely process bottlenecks — Top 3 Hypothesen</div>
            <PainList pains={pains} />
          </section>

          {angle ? (
            <section className="card">
              <div className="card-title">Recommended angle</div>
              <div className="note">
                <b>{angle.avoid}</b>
                <br />→ {angle.angle}
              </div>
            </section>
          ) : null}
        </div>

        {/* Rechte Spalte: Score, Kontakte, Kanalplan */}
        <div className="stack">
          {score ? (
            <section className="card">
              <div className="card-title">HK Lead Score — {score.total}/100</div>
              {score.breakdown.map((b) => (
                <div className="score-row" key={b.dimension} title={b.rationale}>
                  <span className="label">{DIMENSION_LABELS[b.dimension]}</span>
                  <div className="meter">
                    <span style={{ width: `${(b.points / b.max) * 100}%` }} />
                  </div>
                  <span className="points">
                    {b.points}/{b.max}
                  </span>
                </div>
              ))}
              <p className="faint" style={{ marginTop: 10, fontSize: 12 }}>
                Schwelle für Vertriebsaktivität: {SCORE_ACTION_THRESHOLD} Punkte.
              </p>
            </section>
          ) : null}

          <section className="card">
            <div className="card-title">Entscheider & Kontakte</div>
            {contacts.map((c) => {
              const gate = emailSendEnabled(c, company.domain, suppression);
              return (
                <div key={c.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div>
                      <strong>{c.name}</strong>
                      <div className="muted" style={{ fontSize: 12 }}>{c.role}</div>
                    </div>
                    {c.isDecisionMaker ? <span className="pill info">Entscheider</span> : null}
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    {c.channels.map((ch) => (
                      <ChannelPill key={ch.channel + ch.handle} channel={ch.channel} />
                    ))}
                    <EmailStatusPill status={c.emailStatus} />
                  </div>
                  <div className="pain-source" style={{ marginTop: 6 }}>
                    Quelle: {c.source.ref}
                  </div>
                  {!gate.enabled ? (
                    <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
                      EMAIL_SEND_ENABLED = false — {gate.reasons[0]}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, marginTop: 6, color: "var(--good)" }}>
                      EMAIL_SEND_ENABLED = true
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {channelPlan ? (
            <section className="card">
              <div className="card-title">Channel-Plan — {channelPlan.archetype}</div>
              <p className="muted" style={{ marginBottom: 10, fontSize: 13 }}>{channelPlan.rationale}</p>
              <ol className="steps">
                {channelPlan.steps
                  .sort((a, b) => a.order - b.order)
                  .map((s) => (
                    <li key={s.order}>
                      <ChannelPill channel={s.channel} />
                      <span className="muted">{s.action}</span>
                    </li>
                  ))}
              </ol>
            </section>
          ) : null}
        </div>
      </div>

      {/* Entwürfe */}
      <section className="card" style={{ marginTop: 16 }}>
        <div className="card-title">Outreach-Entwürfe — Freigabe durch Vertrieb</div>
        {!actionable ? (
          <div className="note" style={{ marginBottom: 12 }}>
            <b>Score unter {SCORE_ACTION_THRESHOLD}:</b> Entwürfe bleiben gesperrt, bis der
            Account neu bewertet wird.
          </div>
        ) : null}
        {drafts.map((d) => (
          <div className="draft" key={d.id}>
            <div className="draft-head">
              <ChannelPill channel={d.channel} />
              <span className={`pill ${d.status === "approved" ? "good" : d.status === "rejected" ? "bad" : d.status === "sent_manually" ? "info" : ""}`}>
                {d.status === "draft"
                  ? "Wartet auf Freigabe"
                  : d.status === "approved"
                    ? "Freigegeben"
                    : d.status === "rejected"
                      ? "Verworfen"
                      : "Manuell versendet"}
              </span>
            </div>
            <div className="draft-meta">
              <div><b>Why now</b> {d.whyNow}</div>
              <div><b>Action</b> {d.recommendedAction}</div>
            </div>
            <div className="draft-message">{d.message}</div>
            {actionable ? <DraftActions draftId={d.id} status={d.status} message={d.message} /> : null}
          </div>
        ))}
        {drafts.length === 0 ? <div className="empty">Keine Entwürfe.</div> : null}
      </section>
    </>
  );
}
