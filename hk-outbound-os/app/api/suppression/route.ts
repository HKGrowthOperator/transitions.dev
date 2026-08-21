import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { normalizeDomain } from "@/lib/compliance/suppression";
import type { SuppressionScope } from "@/lib/types";

const SCOPES: SuppressionScope[] = ["contact", "company", "domain"];

/** POST /api/suppression { scope, value, reason } — Eintrag anlegen. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    scope?: SuppressionScope;
    value?: string;
    reason?: string;
  };

  if (!body.scope || !SCOPES.includes(body.scope)) {
    return NextResponse.json({ error: "scope muss contact | company | domain sein" }, { status: 400 });
  }
  const rawValue = (body.value ?? "").trim();
  if (!rawValue) {
    return NextResponse.json({ error: "value fehlt" }, { status: 400 });
  }

  const value = body.scope === "domain" ? normalizeDomain(rawValue) : rawValue;
  const entry = await getStore().addSuppression({
    scope: body.scope,
    value,
    reason: body.reason?.trim() || "explicit opt-out",
    createdBy: "app-user",
  });

  return NextResponse.json({ entry }, { status: 201 });
}

/**
 * DELETE /api/suppression?id=…
 *
 * Bewusst vorhanden, aber gedacht für Korrekturen von Tippfehlern —
 * ein echtes Opt-out wird nicht wieder entfernt.
 */
export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id fehlt" }, { status: 400 });
  const removed = await getStore().removeSuppression(id);
  if (!removed) return NextResponse.json({ error: "Eintrag nicht gefunden" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
