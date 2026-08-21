import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { runResearch } from "@/lib/research/engine";
import { checkSuppression, normalizeDomain } from "@/lib/compliance/suppression";

/**
 * POST /api/research { domain }
 *
 * Der V1-Kernflow: Domain rein → fertiger Sales Case raus.
 * Vor der Recherche wird die Suppression-Liste geprüft: eine gesperrte
 * Domain wird gar nicht erst recherchiert.
 */
export async function POST(req: Request) {
  let body: { domain?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültiger Request-Body" }, { status: 400 });
  }

  const domain = normalizeDomain(body.domain ?? "");
  if (!domain || !domain.includes(".")) {
    return NextResponse.json({ error: "Bitte eine gültige Domain angeben (z. B. mueller-maschinenbau.de)" }, { status: 400 });
  }

  const store = getStore();

  const suppression = await store.listSuppression();
  const check = checkSuppression(suppression, { domains: [domain] });
  if (check.suppressed) {
    return NextResponse.json(
      {
        error: `Domain ist gesperrt (DO_NOT_CONTACT): ${check.matchedBy?.reason ?? "Suppression aktiv"}. Keine Recherche, kein Outreach.`,
      },
      { status: 409 },
    );
  }

  try {
    const result = await runResearch(domain);
    await store.saveResearchResult(result);
    return NextResponse.json({ companyId: result.company.id, score: result.score.total });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Recherche fehlgeschlagen";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
