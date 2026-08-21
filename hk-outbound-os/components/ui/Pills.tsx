import type { EmailStatus, Priority } from "@/lib/types";

export function PriorityPill({ priority }: { priority: Priority }) {
  return <span className={`pill ${priority.toLowerCase()}`}>Prio {priority}</span>;
}

const EMAIL_STATUS_META: Record<EmailStatus, { label: string; cls: string }> = {
  unknown: { label: "E-Mail: unbekannt", cls: "" },
  permission_obtained: { label: "Permission liegt vor", cls: "good" },
  existing_customer_exception: { label: "Bestandskunde § 7 III", cls: "good" },
  inbound: { label: "Inbound-Kontakt", cls: "info" },
  blocked: { label: "E-Mail gesperrt", cls: "bad" },
};

export function EmailStatusPill({ status }: { status: EmailStatus }) {
  const meta = EMAIL_STATUS_META[status];
  return <span className={`pill ${meta.cls}`}>{meta.label}</span>;
}

export function ChannelPill({ channel }: { channel: string }) {
  const label =
    channel === "linkedin"
      ? "LinkedIn"
      : channel === "instagram"
        ? "Instagram"
        : channel === "email"
          ? "E-Mail"
          : channel === "phone"
            ? "Telefon"
            : "Task";
  const cls = channel === "email" ? "warn" : channel === "task" ? "" : "info";
  return <span className={`pill ${cls}`}>{label}</span>;
}
