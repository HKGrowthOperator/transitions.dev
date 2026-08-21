import type { RawResearch, ResearchProvider } from "./provider";

/**
 * ClaudeResearchProvider — echte Recherche über die Claude API.
 *
 * Aktiv, sobald ANTHROPIC_API_KEY gesetzt ist (siehe lib/research/index.ts).
 * Nutzt das Web-Search-Tool der API, damit Claude öffentliche Quellen
 * (Website, Impressum, Stellenanzeigen, Social-Kanäle) selbst liest, und
 * erzwingt die RawResearch-Struktur über ein striktes JSON-Schema im Prompt.
 *
 * Leitplanken (fest im Prompt verankert):
 *  - Nur öffentlich zugängliche Informationen. Kein Login, kein Scraping
 *    hinter Zugangsbeschränkungen, kein LinkedIn-Profil-Scraping.
 *  - Vermutungen NIE als Fakten: jede Pain-Hypothese braucht hypothesis,
 *    evidence, confidence und source. Ohne Beleg → keine Hypothese.
 *  - confidence konservativ schätzen; 90+ nur bei sehr starken Belegen.
 */

const SYSTEM_PROMPT = `Du bist die Research Engine des HK Outbound OS.
Unser Produkt: modulare Prozessautomatisierung für industrielle und handwerkliche
Mittelständler — Stufe 1: Anfrageeingang, E-Mail-Klassifikation, Auftragsanlage,
Dashboard, manuelle Freigabe. Stufe 2: Mitarbeiter, Auftragszuweisung, Zeiten,
Kosten, Gegenkalkulation, Abweichungswarnungen. Stufe 3: Outbound-Prozesse,
Rechnungsstellung, Integrationen.

Recherchiere das übergebene Unternehmen ausschließlich über öffentliche Quellen
(Website, Impressum, Karriereseiten, Jobportale, öffentliche Social-Profile,
Presse). Kein Scraping hinter Logins, keine LinkedIn-Profildaten.

Regeln:
1. Stelle Vermutungen NIE als Fakten dar. Jede Pain-Hypothese enthält
   hypothesis, evidence, confidence (0-100, konservativ) und source.
2. Wenn du etwas nicht belegen kannst, lass es weg oder markiere es als unbekannt.
3. Bewerte die fünf Score-Dimensionen (icpFit, processComplexity,
   automationPotential, buyingSignals, decisionMakerAccess) jeweils als ratio
   0..1 mit kurzer Begründung.
4. Wähle Pain-Hypothesen NUR aus diesem Katalog (catalogId):
   inquiry-intake, manual-email-sorting, order-capture, internal-handover,
   missing-order-status, employee-assignment, working-times,
   material-project-costs, target-actual-deviation, post-calculation,
   delayed-projects, invoicing, duplicate-data-entry, excel-paper-islands,
   missing-management-overview.
5. Verkaufe nie "KI-Automatisierung" als Angle — formuliere den Nutzen in
   Prozess-Transparenz zwischen Auftrag, Ausführung, Kosten und Rechnung.
6. E-Mail-Entwürfe sind IMMER als "nur nach Permission versendbar" zu verstehen.
7. Suche aktiv nach Why-now-Triggern (triggerId aus diesem Katalog):
   hiring-dispatcher, hiring-commercial, hiring-project-lead, hiring-calculator,
   growth, new-location, hiring-surge, new-production, new-management,
   erp-digitalization, qm-role, new-service-unit, hiring-field-staff.
   Ohne belegbaren Trigger: triggers = [] — das System schreibt dann NICHT an.
   Der angle eines Triggers lautet nie "wir ersetzen Ihren Mitarbeiter",
   sondern immer in Richtung: "Bevor Sie zusätzliche Kapazität für
   administrative Übergaben aufbauen, prüfen, welcher Teil automatisierbar ist."
8. Trenne Wissensebenen strikt: facts mit kind "verified" (belegt, z. B.
   Impressum), "estimate" (geschätzt) — Vermutungen gehören in painCandidates,
   NIE in facts. Liste unter openQuestions, was Discovery klären muss
   (z. B. bestehendes ERP — Systemnutzung nie behaupten).
9. Baue das Buying Committee ab (persona ceo/commercial/operations/…):
   Wer leidet, wer entscheidet, wer beeinflusst? Jede Persona bekommt eine
   eigene insightQuestion (GF: Marge/Führungszeit, kaufm. Leitung:
   Rechnung/Soll-Ist, Betriebsleitung: Status/Übergaben).
10. Antworte AUSSCHLIESSLICH mit einem JSON-Objekt nach dem RawResearch-Schema,
   ohne Markdown, ohne Erklärtext.`;

function buildUserPrompt(domain: string): string {
  return `Recherchiere: ${domain}

Antwortformat (RawResearch, exakt diese Struktur):
{
  "profile": { "name": string, "kind": "industrial"|"craft"|"service"|"unknown",
    "businessModel": "project"|"recurring"|"mixed"|"unknown",
    "employeeEstimate": number|null, "locations": string[], "city": string|null,
    "summary": string, "knownSystems": string[],
    "socialChannels": [{ "channel": "linkedin"|"instagram"|"email"|"phone"|"website", "url": string, "active": boolean }] },
  "signals": [{ "type": "hiring"|"growth"|"digitalization"|"process"|"social"|"other",
    "title": string, "detail": string,
    "source": { "ref": string, "excerpt": string, "retrievedAt": string } }],
  "triggers": [{ "triggerId": string, "title": string, "detail": string,
    "detectedAt": string, "relevance": number, "angle": string,
    "source": { "ref": string, "excerpt": string, "retrievedAt": string } }],
  "dimensions": [{ "dimension": "icpFit"|"processComplexity"|"automationPotential"|"buyingSignals"|"decisionMakerAccess",
    "ratio": number, "rationale": string }],
  "painCandidates": [{ "catalogId": string, "hypothesis": string, "evidence": string,
    "confidence": number, "source": { "ref": string, "excerpt": string, "retrievedAt": string } }],
  "facts": [{ "label": string, "value": string, "kind": "verified"|"estimate"|"hypothesis",
    "confidence": number, "source": { "ref": string, "excerpt": string, "retrievedAt": string } }],
  "openQuestions": [{ "label": string, "why": string }],
  "contacts": [{ "name": string, "role": string,
    "persona": "ceo"|"commercial"|"operations"|"backoffice"|"it"|"other",
    "isDecisionMaker": boolean, "decisionPower": "high"|"medium"|"low",
    "painInfluence": "very_high"|"high"|"medium"|"low",
    "caresAbout": string[], "insightQuestion": string,
    "channels": [{ "channel": "linkedin"|"instagram"|"email"|"phone", "handle": string, "active": boolean }],
    "email": string|null, "source": { "ref": string, "excerpt": string, "retrievedAt": string } }],
  "angle": { "headline": string, "avoid": string, "angle": string },
  "channelPlan": { "archetype": string, "rationale": string,
    "steps": [{ "order": number, "channel": "linkedin"|"instagram"|"email"|"phone"|"task", "action": string }] },
  "drafts": [{ "channel": "linkedin"|"instagram"|"email", "whyNow": string,
    "painRef": string|null, "recommendedAction": string, "message": string }]
}`;
}

export class ClaudeResearchProvider implements ResearchProvider {
  readonly name = "claude";

  constructor(
    private readonly apiKey: string,
    private readonly model: string = process.env.HK_RESEARCH_MODEL || "claude-sonnet-5",
  ) {}

  async research(domain: string): Promise<RawResearch> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 8000,
        system: SYSTEM_PROMPT,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 8 }],
        messages: [{ role: "user", content: buildUserPrompt(domain) }],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Claude API ${res.status}: ${body.slice(0, 400)}`);
    }

    const data = (await res.json()) as {
      content: { type: string; text?: string }[];
    };
    const text = data.content
      .filter((b) => b.type === "text" && typeof b.text === "string")
      .map((b) => b.text)
      .join("\n");

    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd <= jsonStart) {
      throw new Error("Claude research response contained no JSON object");
    }
    return JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as RawResearch;
  }
}
