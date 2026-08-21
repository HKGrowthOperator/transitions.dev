import Link from "next/link";
import { getStore } from "@/lib/db";
import { TaskToggle } from "@/components/tasks/TaskToggle";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const store = getStore();
  const tasks = await store.listTasks();
  const companies = await store.listCompanies();
  const nameOf = (id: string | null) => companies.find((c) => c.id === id)?.name ?? null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-sub">
            Was der Vertrieb als Nächstes tut: Reviews, Calls, Follow-ups. Tasks entstehen
            automatisch aus Recherche-Ergebnissen und (ab V2) aus Reply-Klassifikation.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="data">
          <thead>
            <tr>
              <th>Task</th>
              <th>Account</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id} style={{ opacity: t.status === "done" ? 0.55 : 1 }}>
                <td>
                  <strong>{t.title}</strong>
                  <div className="muted" style={{ fontSize: 13 }}>{t.detail}</div>
                </td>
                <td>
                  {t.companyId ? (
                    <Link href={`/accounts/${t.companyId}`}>{nameOf(t.companyId)}</Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <span className={`pill ${t.status === "open" ? "warn" : t.status === "done" ? "good" : ""}`}>
                    {t.status === "open" ? "Offen" : t.status === "done" ? "Erledigt" : "Zurückgestellt"}
                  </span>
                </td>
                <td style={{ textAlign: "right" }}>
                  <TaskToggle taskId={t.id} status={t.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {tasks.length === 0 ? <div className="empty">Keine Tasks.</div> : null}
      </div>
    </>
  );
}
