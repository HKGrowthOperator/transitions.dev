import { Sidebar } from "@/components/shell/Sidebar";

/** Interne App-Shell mit Navigation — öffentliche Seiten (X-Ray, Demo) liegen außerhalb. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">{children}</main>
    </div>
  );
}
