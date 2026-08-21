import type { Metadata } from "next";
import { Sidebar } from "@/components/shell/Sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "HK Outbound OS",
  description:
    "Research-first Outbound-Intelligence für industrielle und handwerkliche Mittelständler",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <div className="shell">
          <Sidebar />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
