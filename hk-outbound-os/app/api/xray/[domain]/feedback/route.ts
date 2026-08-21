import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { normalizeDomain } from "@/lib/compliance/suppression";
import { PAIN_CATALOG } from "@/lib/pain-engine/catalog";
import type { PainCatalogId } from "@/lib/types";

/**
 * POST /api/xray/:domain/feedback { choice }
 *
 * „Correct our AI“: Der Empfänger sagt uns, welche Annahme (nicht) stimmt.
 * Jede Antwort — auch „trifft alles nicht zu“ — erzeugt einen Sales Task,
 * denn ab jetzt existiert Kommunikation.
 */
export async function POST(req: Request, ctx: { params: Promise<{ domain: string }> }) {
  const { domain: raw } = await ctx.params;
  const domain = normalizeDomain(decodeURIComponent(raw));
  const body = (await req.json().catch(() => ({}))) as { choice?: string };

  const validPain = PAIN_CATALOG.some((p) => p.id === body.choice);
  if (!body.choice || (!validPain && body.choice !== "none")) {
    return NextResponse.json({ error: "Ungültige Auswahl" }, { status: 400 });
  }

  const store = getStore();
  const bundle = await store.getAccountBundleByDomain(domain);
  if (!bundle) return NextResponse.json({ error: "Unbekannte Analyse" }, { status: 404 });

  const choice = body.choice as PainCatalogId | "none";
  const feedback = await store.addXrayFeedback({ companyId: bundle.company.id, choice });

  const label =
    choice === "none"
      ? "„Trifft alles nicht zu“"
      : `Bestätigt: ${PAIN_CATALOG.find((p) => p.id === choice)?.label}`;

  await store.addTask({
    companyId: bundle.company.id,
    contactId: bundle.contacts.find((c) => c.isDecisionMaker)?.id ?? null,
    title: `X-Ray-Antwort von ${bundle.company.name}`,
    detail: `${label}. Persönlich zurückmelden — korrigierte Prozessskizze schicken, KEIN Pitch. Antwort kam über die öffentliche Analyse-Seite.`,
    dueAt: null,
  });

  return NextResponse.json({ ok: true, feedbackId: feedback.id }, { status: 201 });
}
