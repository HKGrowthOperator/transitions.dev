import Link from "next/link";
import { getStore } from "@/lib/db";
import { ChannelPill, EmailStatusPill } from "@/components/ui/Pills";
import { emailSendEnabled } from "@/lib/compliance/email-gate";

export const dynamic = "force-dynamic";

export default async function ContactsPage() {
  const store = getStore();
  const contacts = await store.listContacts();
  const companies = await store.listCompanies();
  const suppression = await store.listSuppression();
  const companyOf = (id: string) => companies.find((c) => c.id === id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-sub">
            Entscheider und Ansprechpartner. Die Spalte „E-Mail-Gate“ zeigt live, ob § 7 UWG
            und Suppression einen Versand erlauben würden — technisch erzwungen, nicht nur Konvention.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Unternehmen</th>
              <th>Kanäle</th>
              <th>E-Mail-Status</th>
              <th>E-Mail-Gate</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => {
              const company = companyOf(c.companyId);
              const gate = company ? emailSendEnabled(c, company.domain, suppression) : null;
              return (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                    <div className="muted" style={{ fontSize: 12 }}>{c.role}</div>
                  </td>
                  <td>
                    {company ? <Link href={`/accounts/${company.id}`}>{company.name}</Link> : "—"}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {c.channels.map((ch) => (
                        <ChannelPill key={ch.channel + ch.handle} channel={ch.channel} />
                      ))}
                    </div>
                  </td>
                  <td><EmailStatusPill status={c.emailStatus} /></td>
                  <td>
                    {gate?.enabled ? (
                      <span className="pill good">EMAIL_SEND_ENABLED</span>
                    ) : (
                      <span className="pill bad" title={gate?.reasons.join(" · ")}>
                        Gesperrt
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {contacts.length === 0 ? <div className="empty">Keine Kontakte.</div> : null}
      </div>
    </>
  );
}
