import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import type { TaskStatus } from "@/lib/types";

const ALLOWED: TaskStatus[] = ["open", "done", "snoozed"];

/** PATCH /api/tasks/:id { status } */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { status?: TaskStatus };

  if (!body.status || !ALLOWED.includes(body.status)) {
    return NextResponse.json({ error: "status muss open | done | snoozed sein" }, { status: 400 });
  }

  const task = await getStore().updateTaskStatus(id, body.status);
  if (!task) return NextResponse.json({ error: "Task nicht gefunden" }, { status: 404 });
  return NextResponse.json({ task });
}
