"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { TaskStatus } from "@/lib/types";

export function TaskToggle({ taskId, status }: { taskId: string; status: TaskStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function set(next: TaskStatus) {
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    startTransition(() => router.refresh());
  }

  return status === "open" ? (
    <button className="btn" onClick={() => set("done")} disabled={pending}>
      Erledigt
    </button>
  ) : (
    <button className="btn" onClick={() => set("open")} disabled={pending}>
      Wieder öffnen
    </button>
  );
}
