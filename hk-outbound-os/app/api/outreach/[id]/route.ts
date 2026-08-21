import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import type { DraftStatus } from "@/lib/types";

const ALLOWED: DraftStatus[] = ["approved", "rejected", "sent_manually", "draft"];

/** PATCH /api/outreach/:id { status } — Human Approval für Entwürfe. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { status?: DraftStatus };

  if (!body.status || !ALLOWED.includes(body.status)) {
    return NextResponse.json({ error: "status muss approved | rejected | sent_manually | draft sein" }, { status: 400 });
  }

  const draft = await getStore().updateDraftStatus(id, body.status);
  if (!draft) return NextResponse.json({ error: "Entwurf nicht gefunden" }, { status: 404 });
  return NextResponse.json({ draft });
}
