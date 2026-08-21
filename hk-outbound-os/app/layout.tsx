import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HK Outbound OS",
  description:
    "Research-first Outbound-Intelligence für industrielle und handwerkliche Mittelständler",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
