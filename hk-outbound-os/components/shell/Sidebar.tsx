"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV: { section: string; items: { href: string; label: string; soon?: string }[] }[] = [
  {
    section: "Intelligence",
    items: [
      { href: "/dashboard", label: "Overview" },
      { href: "/accounts", label: "Accounts" },
      { href: "/contacts", label: "Contacts" },
      { href: "/research", label: "Research" },
      { href: "/triggers", label: "Trigger Radar" },
    ],
  },
  {
    section: "Execution",
    items: [
      { href: "/outreach", label: "Outreach" },
      { href: "/inbox", label: "Inbox", soon: "V2" },
      { href: "/tasks", label: "Tasks" },
      { href: "/sequences", label: "Sequences", soon: "V2" },
    ],
  },
  {
    section: "Steuerung",
    items: [
      { href: "/plays", label: "Plays" },
      { href: "/analytics", label: "Analytics", soon: "V3" },
      { href: "/suppression", label: "Suppression" },
      { href: "/settings", label: "Settings" },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="brand">
        <span className="brand-mark">HK</span>
        <span>
          <div className="brand-name">HK OUTBOUND</div>
          <div className="brand-sub">Operating System</div>
        </span>
      </Link>

      <nav className="nav">
        {NAV.map((group) => (
          <div key={group.section}>
            <div className="nav-section">{group.section}</div>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={pathname?.startsWith(item.href) ? "active" : ""}
              >
                <span>{item.label}</span>
                {item.soon ? <span className="soon">{item.soon}</span> : null}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
