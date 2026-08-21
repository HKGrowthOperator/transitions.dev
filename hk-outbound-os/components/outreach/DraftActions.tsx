"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DraftStatus } from "@/lib/types";

/**
 * Human-Approval-Aktionen für einen Outreach-Entwurf.
 * "Mark as sent" heißt: der Vertrieb hat die Nachricht SELBST über den
 * jeweiligen Kanal verschickt — das System versendet in V1 nichts.
 */
export function DraftActions({
  draftId,
  status,
  message,
  qaRejected = false,
}: {
  draftId: string;
  status: DraftStatus;
  message: string;
  /** Message QA hat abgelehnt → Freigabe ist blockiert, bis der Text überarbeitet ist */
  qaRejected?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);

  async function setStatus(next: DraftStatus) {
    await fetch(`/api/outreach/${draftId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    startTransition(() => router.refresh());
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard nicht verfügbar (z. B. ohne HTTPS) — kein harter Fehler.
    }
  }

  return (
    <div className="draft-actions">
      <button className="btn" onClick={copy} disabled={pending}>
        {copied ? "✓ Kopiert" : "Copy"}
      </button>
      {status === "draft" ? (
        <>
          <button
            className="btn primary"
            onClick={() => setStatus("approved")}
            disabled={pending || qaRejected}
            title={qaRejected ? "Message QA hat abgelehnt — Text zuerst überarbeiten" : undefined}
          >
            {qaRejected ? "QA blockiert Freigabe" : "Freigeben"}
          </button>
          <button className="btn danger" onClick={() => setStatus("rejected")} disabled={pending}>
            Verwerfen
          </button>
        </>
      ) : null}
      {status === "approved" ? (
        <button className="btn primary" onClick={() => setStatus("sent_manually")} disabled={pending}>
          Mark as sent
        </button>
      ) : null}
      {status === "rejected" ? (
        <button className="btn" onClick={() => setStatus("draft")} disabled={pending}>
          Zurück auf Entwurf
        </button>
      ) : null}
    </div>
  );
}
