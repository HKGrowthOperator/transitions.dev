import Link from "next/link";
import { getStore } from "@/lib/db";
import { ChannelPill } from "@/components/ui/Pills";
import { DraftActions } from "@/components/outreach/DraftActions";
import { QaBadge } from "@/components/outreach/QaBadge";
import { runMessageQa } from "@/lib/qa/message-qa";

export const dynamic = "force-dynamic";

export default async function OutreachPage() {
  const store = getStore();
  const drafts = await store.listDrafts();
  const companies = await store.listCompanies();
  const nameOf = (id: string) => companies.find((c) => c.id === id)?.name ?? "—";

  const pending = drafts.filter((d) => d.status === "draft");
  const decided = drafts.filter((d) => d.status !== "draft");

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Outreach</h1>
          <p className="page-sub">
            Human Approval: Jede Nachricht wird hier freigegeben und vom Vertrieb selbst
            versendet. Das System automatisiert das Denken — nicht den LinkedIn-Account.
          </p>
        </div>
      </div>

      <div className="note" style={{ marginBottom: 16 }}>
        <b>Kanal-Regeln:</b> LinkedIn/Instagram immer manuell (Copy → selbst senden →
        „Mark as sent“). E-Mail nur, wenn das § 7 UWG-Gate für den Kontakt grün ist —
        in V1 grundsätzlich kein automatischer Versand.
      </div>

      <section className="card">
        <div className="card-title">Ready for review ({pending.length})</div>
        {pending.map((d) => {
          const qa = runMessageQa(d.message);
          return (
            <div className="draft" key={d.id}>
              <div className="draft-head">
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <ChannelPill channel={d.channel} />
                  <Link href={`/accounts/${d.companyId}`}>
                    <strong>{nameOf(d.companyId)}</strong>
                  </Link>
                </div>
              </div>
              <div className="draft-meta">
                <div><b>Why now</b> {d.whyNow}</div>
                <div><b>Action</b> {d.recommendedAction}</div>
              </div>
              <div className="draft-message">{d.message}</div>
              <QaBadge message={d.message} />
              <DraftActions draftId={d.id} status={d.status} message={d.message} qaRejected={qa.verdict === "reject"} />
            </div>
          );
        })}
        {pending.length === 0 ? <div className="empty">Keine offenen Entwürfe.</div> : null}
      </section>

      <section className="card">
        <div className="card-title">Entschieden ({decided.length})</div>
        <table className="data">
          <tbody>
            {decided.map((d) => (
              <tr key={d.id}>
                <td style={{ width: 110 }}><ChannelPill channel={d.channel} /></td>
                <td>
                  <Link href={`/accounts/${d.companyId}`}>{nameOf(d.companyId)}</Link>
                </td>
                <td className="muted">{d.message.slice(0, 80)}…</td>
                <td style={{ textAlign: "right" }}>
                  <span className={`pill ${d.status === "approved" ? "good" : d.status === "rejected" ? "bad" : "info"}`}>
                    {d.status === "approved" ? "Freigegeben" : d.status === "rejected" ? "Verworfen" : "Versendet"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {decided.length === 0 ? <div className="empty">Noch keine Entscheidungen.</div> : null}
      </section>
    </>
  );
}
