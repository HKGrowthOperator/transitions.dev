import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { normalizeDomain } from "@/lib/compliance/suppression";
import { PAIN_CATALOG, painById } from "@/lib/pain-engine/catalog";
import type { MemoryKind, PainCatalogId, XrayVerdict } from "@/lib/types";

/**
 * POST /api/xray/:domain/feedback { choice, verdict }
 *
 * „Correct our AI“: Der Empfänger bewertet eine Hypothese mit
 * Stimmt / Teilweise / Stimmt nicht — oder lehnt das ganze Modell ab
 * (choice: "none"). Jede Antwort ist Discovery:
 *   - sie wird als XrayFeedback gespeichert,
 *   - sie erzeugt einen Account-Memory-Eintrag (bestätigt/abgelehnt —
 *     das System wiederholt abgelehnte Annahmen nie wieder),
 *   - sie erzeugt einen Sales Task mit SLA-Charakter (persönlich antworten).
 */

const VERDICTS: XrayVerdict[] = ["confirmed", "partial", "rejected"];

export async function POST(req: Request, ctx: { params: Promise<{ domain: string }> }) {
  const { domain: raw } = await ctx.params;
  const domain = normalizeDomain(decodeURIComponent(raw));
  const body = (await req.json().catch(() => ({}))) as { choice?: string; verdict?: XrayVerdict };

  const isNone = body.choice === "none";
  const validPain = PAIN_CATALOG.some((p) => p.id === body.choice);
  if (!body.choice || (!validPain && !isNone)) {
    return NextResponse.json({ error: "Ungültige Auswahl" }, { status: 400 });
  }
  const verdict: XrayVerdict = isNone ? "rejected" : (body.verdict ?? "confirmed");
  if (!VERDICTS.includes(verdict)) {
    return NextResponse.json({ error: "Ungültiges Verdict" }, { status: 400 });
  }

  const store = getStore();
  const bundle = await store.getAccountBundleByDomain(domain);
  if (!bundle) return NextResponse.json({ error: "Unbekannte Analyse" }, { status: 404 });

  const choice = body.choice as PainCatalogId | "none";
  const feedback = await store.addXrayFeedback({ companyId: bundle.company.id, choice, verdict });

  // Account Memory: bestätigte und abgelehnte Annahmen dauerhaft festhalten.
  let memoryKind: MemoryKind;
  let memoryText: string;
  if (isNone) {
    memoryKind = "assumption_rejected";
    memoryText = "Empfänger: Alle drei Prozess-Hypothesen treffen nicht zu — Modell neu aufsetzen, alte Annahmen nicht wiederholen.";
  } else {
    const label = painById(choice as PainCatalogId).label;
    memoryKind =
      verdict === "confirmed" ? "pain_confirmed" : verdict === "partial" ? "pain_partial" : "assumption_rejected";
    memoryText =
      verdict === "confirmed"
        ? `Empfänger bestätigt Hypothese: ${label}.`
        : verdict === "partial"
          ? `Empfänger: ${label} stimmt teilweise — im Gespräch präzisieren.`
          : `Empfänger lehnt Hypothese ab: ${label} — NICHT erneut behaupten.`;
  }
  await store.addMemory({ companyId: bundle.company.id, kind: memoryKind, text: memoryText });

  const summary = isNone
    ? "„Trifft alles nicht zu“"
    : `${painById(choice as PainCatalogId).label}: ${verdict === "confirmed" ? "bestätigt" : verdict === "partial" ? "teilweise" : "abgelehnt"}`;

  await store.addTask({
    companyId: bundle.company.id,
    contactId: bundle.contacts.find((c) => c.isDecisionMaker)?.id ?? null,
    title: `X-Ray-Antwort von ${bundle.company.name}`,
    detail: `${summary}. SLA < 30 min: persönlich zurückmelden, korrigierte Prozessskizze schicken, KEIN Pitch.`,
    dueAt: null,
  });

  return NextResponse.json({ ok: true, feedbackId: feedback.id }, { status: 201 });
}
