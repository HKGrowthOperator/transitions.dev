import type { PainCatalogId } from "../types";
import type { RawResearch, ResearchProvider } from "./provider";

/**
 * Deterministischer Mock-Provider für Entwicklung und Demo.
 *
 * Erzeugt aus dem Domain-String reproduzierbare, aber plausible Recherche-
 * Ergebnisse (gleiche Domain → gleiches Ergebnis). Er markiert alle Quellen
 * als "mock:", damit im UI erkennbar bleibt, dass keine echte Recherche lief.
 */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick<T>(arr: readonly T[], seed: number): T {
  return arr[(seed >>> 0) % arr.length];
}

function titleCaseFromDomain(domain: string): string {
  const base = domain.replace(/^www\./, "").split(".")[0];
  return base
    .split(/[-_]/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

const KINDS = ["industrial", "craft", "industrial", "service"] as const;
const CITIES = ["Gummersbach", "Remscheid", "Olpe", "Siegen", "Lüdenscheid", "Wipperfürth"] as const;
const TRADES = [
  "Sondermaschinenbau",
  "Werkzeugbau",
  "Metallbau und Montage",
  "Elektrotechnik und Schaltanlagenbau",
  "Anlagen- und Rohrleitungsbau",
  "Tischlerei und Innenausbau",
] as const;

export class MockResearchProvider implements ResearchProvider {
  readonly name = "mock";

  async research(domain: string): Promise<RawResearch> {
    const seed = hash(domain);
    const now = new Date().toISOString();
    const name = `${titleCaseFromDomain(domain)} GmbH`;
    const kind = pick(KINDS, seed);
    const city = pick(CITIES, seed >>> 3);
    const trade = pick(TRADES, seed >>> 5);
    const employees = 12 + (seed % 48); // 12–59
    const openJobs = 1 + (seed % 5);
    const hasInstagram = seed % 3 !== 0;
    const gfName = pick(["Thomas Weber", "Sabine Krämer", "Michael Bergmann", "Andrea Vogt"] as const, seed >>> 7);

    const src = (ref: string, excerpt: string) => ({ ref: `mock:${ref}`, excerpt, retrievedAt: now });

    const painCandidates: { id: PainCatalogId; hyp: string; ev: string; conf: number }[] = [
      {
        id: "internal-handover",
        hyp: "Hohe Wahrscheinlichkeit manueller Übergaben zwischen Anfrage, Kalkulation und Ausführung, weil das Unternehmen individuelle Projekte mit Montage abwickelt.",
        ev: `Website beschreibt ${trade} als Projektgeschäft mit Montage beim Kunden; keine Portal- oder Statuslösung erkennbar.`,
        conf: 74 + (seed % 14),
      },
      {
        id: "missing-order-status",
        hyp: "Vermutlich fehlt eine laufende Projekt- und Kostenübersicht über parallele Aufträge.",
        ev: `${openJobs} offene Stellen deuten auf wachsende Auftragslage; keine erkennbare Projektmanagement-Software.`,
        conf: 66 + (seed % 16),
      },
      {
        id: "post-calculation",
        hyp: "Nachkalkulation erfolgt wahrscheinlich spät oder stichprobenartig, da Zeiten und Materialkosten nicht laufend digital erfasst werden.",
        ev: "Individuelle Angebote laut Website; kleines kaufmännisches Team bei dieser Unternehmensgröße üblich.",
        conf: 58 + (seed % 14),
      },
      {
        id: "working-times",
        hyp: "Arbeitszeiten der Montage-Teams werden vermutlich noch auf Papier oder in Excel erfasst.",
        ev: "Montageeinsätze beim Kunden; keine Zeiterfassungs-App in Stellenanzeigen oder Website erwähnt.",
        conf: 52 + (seed % 18),
      },
    ];

    return {
      profile: {
        name,
        kind,
        businessModel: "project",
        employeeEstimate: employees,
        locations: [city],
        city,
        summary: `${trade}, projektbasierte Fertigung mit Montage beim Kunden, individuelle Angebote und Kalkulationen.`,
        knownSystems: seed % 2 === 0 ? ["Lexware (vermutet, Stellenanzeige)"] : [],
        socialChannels: [
          { channel: "website", url: `https://${domain}`, active: true },
          { channel: "linkedin", url: `https://www.linkedin.com/company/${domain.split(".")[0]}`, active: seed % 4 !== 1 },
          ...(hasInstagram
            ? [{ channel: "instagram" as const, url: `https://instagram.com/${domain.split(".")[0]}`, active: true }]
            : []),
        ],
      },
      signals: [
        {
          type: "hiring",
          title: `${openJobs} offene Stellen`,
          detail: `Darunter Produktions-/Montagemitarbeiter — Hinweis auf wachsendes Projektgeschäft und Auslastung.`,
          source: src("website:/karriere", `„Wir suchen Verstärkung (m/w/d)“ — ${openJobs} Anzeigen`),
        },
        {
          type: "process",
          title: "Projektgeschäft mit Montage",
          detail: "Individuelle Projekte, Aufmaß/Planung, Fertigung und Montage vor Ort — viele Übergabepunkte.",
          source: src("website:/leistungen", `„Von der Planung bis zur Montage — alles aus einer Hand“`),
        },
        ...(hasInstagram
          ? [
              {
                type: "social" as const,
                title: "Aktiver Instagram-Account",
                detail: "Regelmäßige Projekt-Posts — Kanal für warme Kontaktaufnahme geeignet.",
                source: src("social:instagram", "Letzter Post vor wenigen Tagen"),
              },
            ]
          : []),
        {
          type: "digitalization",
          title: "Kein Kundenportal / keine Statuslösung erkennbar",
          detail: "Website nennt Telefon und E-Mail als einzige Kanäle für Anfragen und Rückfragen.",
          source: src("website:/kontakt", "Kontaktformular + info@-Adresse"),
        },
      ],
      triggers:
        // Etwa jede vierte Firma hat KEINEN Why-now-Trigger — sie bleibt auf
        // Beobachtung. Genau das soll das Radar demonstrieren.
        seed % 4 === 2
          ? []
          : [
              {
                triggerId: "hiring-commercial",
                title: "Kaufmännischer Mitarbeiter für Auftragsabwicklung gesucht",
                detail: `Stellenanzeige, veröffentlicht vor ${1 + (seed % 6)} Tagen. Auftragsabwicklung wird wahrscheinlich personell skaliert.`,
                detectedAt: now,
                relevance: 82 + (seed % 10),
                angle:
                  "Nicht „wir ersetzen Ihren Mitarbeiter“ — sondern: Bevor Sie zusätzliche Kapazität für administrative Übergaben aufbauen, könnte es interessant sein zu prüfen, welcher Teil davon automatisierbar ist.",
                source: src("jobs:indeed", "„Kaufmännischer Mitarbeiter Auftragsabwicklung (m/w/d)“"),
              },
              ...(seed % 3 === 0
                ? [
                    {
                      triggerId: "hiring-field-staff" as const,
                      title: "Monteure für den Außendienst gesucht",
                      detail: "Mehr Montage-Einsätze bedeuten mehr Übergaben zwischen Büro und Baustelle.",
                      detectedAt: now,
                      relevance: 68,
                      angle:
                        "Mehr Leute draußen heißt mehr Zeiten, Status und Rückfragen — wie kommen die heute zurück ins Büro?",
                      source: src("website:/karriere", "„Monteur (m/w/d) im Außendienst“"),
                    },
                  ]
                : []),
            ],
      dimensions: [
        {
          dimension: "icpFit",
          ratio: 0.9 - (seed % 3) * 0.06,
          rationale: `${kind === "craft" ? "Handwerksbetrieb" : "Industrieller Mittelständler"}, ~${employees} MA, Projektgeschäft — Kern-ICP.`,
        },
        {
          dimension: "processComplexity",
          ratio: 0.85 - (seed % 4) * 0.05,
          rationale: "Individuelle Projekte, Montage vor Ort, mehrere Übergabepunkte zwischen Büro und Ausführung.",
        },
        {
          dimension: "automationPotential",
          ratio: 0.82 - (seed % 3) * 0.05,
          rationale: "Anfrage→Auftrag→Zeiten→Nachkalkulation heute vermutlich manuell — deckt Stufe 1–2 des Produkts ab.",
        },
        {
          dimension: "buyingSignals",
          ratio: 0.55 + (seed % 4) * 0.05,
          rationale: `${openJobs} offene Stellen und wachsendes Projektgeschäft; kein akuter Auslöser öffentlich sichtbar.`,
        },
        {
          dimension: "decisionMakerAccess",
          ratio: 0.8,
          rationale: `Geschäftsführung (${gfName}) im Impressum benannt${seed % 4 !== 1 ? ", LinkedIn-Profil vorhanden" : ""}.`,
        },
      ],
      painCandidates: painCandidates.map((p) => ({
        catalogId: p.id,
        hypothesis: p.hyp,
        evidence: p.ev,
        confidence: Math.min(92, p.conf),
        source: src("website+jobs", p.ev),
      })),
      facts: [
        {
          label: "Geschäftsführung",
          value: gfName,
          kind: "verified",
          confidence: 100,
          source: src("impressum", `Geschäftsführer: ${gfName}`),
        },
        {
          label: "Leistungsspektrum",
          value: trade,
          kind: "verified",
          confidence: 95,
          source: src("website:/leistungen", trade),
        },
        {
          label: "Mitarbeiterzahl",
          value: `~${employees} (${employees - 8}–${employees + 8})`,
          kind: "estimate",
          confidence: 70 + (seed % 12),
          source: src("website:/team + jobs", "Teamseite und Stellenanzeigen"),
        },
        {
          label: "Geschäftsmodell",
          value: "Projektgeschäft mit Montage",
          kind: "estimate",
          confidence: 82,
          source: src("website:/leistungen", "„Von der Planung bis zur Montage“"),
        },
      ],
      openQuestions: [
        { label: "Bestehendes ERP/System", why: "Entscheidet über Integration (Stufe 3) vs. Ersatz — NICHT Excel-Nutzung behaupten." },
        { label: "Wer kalkuliert heute?", why: "Bestimmt Einstiegspersona für Nachkalkulations-Pain." },
        { label: "Auftragsvolumen pro Monat", why: "Basis für seriöse Aufwandsschätzung im €-Rechner." },
      ],
      contacts: [
        {
          name: gfName,
          role: "Geschäftsführung",
          persona: "ceo",
          isDecisionMaker: true,
          decisionPower: "high",
          painInfluence: "high",
          caresAbout: ["Marge", "Wachstum", "Übersicht", "Führungszeit"],
          insightQuestion:
            "Wann sehen Sie eigentlich, dass ein Auftrag seine geplante Marge verliert?",
          channels: [
            ...(seed % 4 !== 1
              ? [{ channel: "linkedin" as const, handle: `linkedin.com/in/${gfName.toLowerCase().replace(/\s/g, "-")}`, active: true }]
              : []),
            { channel: "phone" as const, handle: "Zentrale (Impressum)", active: true },
          ],
          email: null,
          source: src("impressum", `Geschäftsführer: ${gfName}`),
        },
        {
          name: pick(["Thomas Becker", "Jens Albrecht", "Petra Wolf"] as const, seed >>> 9),
          role: "Betriebsleitung",
          persona: "operations",
          isDecisionMaker: false,
          decisionPower: "medium",
          painInfluence: "very_high",
          caresAbout: ["Auftragsstatus", "Ressourcen", "Verzögerungen", "Mitarbeiter"],
          insightQuestion:
            "Wie kommt bei Ihnen eine Änderung aus dem Büro zuverlässig beim Mitarbeiter an?",
          channels: [{ channel: "phone" as const, handle: "Zentrale (Durchwahl unbekannt)", active: true }],
          email: null,
          source: src("website:/team", "Teamseite: Betriebsleitung"),
        },
        {
          name: pick(["Lisa Schneider", "Anja Roth", "Katrin Busch"] as const, seed >>> 11),
          role: "Kaufmännische Leitung",
          persona: "commercial",
          isDecisionMaker: false,
          decisionPower: "medium",
          painInfluence: "high",
          caresAbout: ["Rechnung", "Nachkalkulation", "Soll/Ist", "offene Vorgänge"],
          insightQuestion:
            "Wie viel Handarbeit liegt zwischen abgeschlossenem Auftrag und fakturierbarer Rechnung?",
          channels: [{ channel: "phone" as const, handle: "Zentrale", active: true }],
          email: null,
          source: src("website:/team", "Teamseite: Verwaltung"),
        },
      ],
      angle: {
        headline: "Transparenz statt KI-Schlagwort",
        avoid: "Nicht „KI-Automatisierung“ verkaufen.",
        angle:
          "Transparenz zwischen Auftrag, Ausführung, Kosten und Rechnung — vom Anfrageeingang bis zur Nachkalkulation in einem Fluss.",
      },
      channelPlan: {
        archetype: seed % 4 !== 1 ? "GF auf LinkedIn erreichbar" : "Wenig LinkedIn, Ansprechpartner bekannt",
        rationale:
          seed % 4 !== 1
            ? "Geschäftsführung mit aktivem LinkedIn-Profil — persönlicher Connect vor allem anderen."
            : "Kaum LinkedIn-Präsenz; Erstkontakt telefonisch, E-Mail nur nach Permission.",
        steps:
          seed % 4 !== 1
            ? [
                { order: 1, channel: "linkedin", action: "Connect mit persönlicher Notiz (manuell)" },
                { order: 2, channel: "linkedin", action: "Nachricht nach Annahme — Pain-Bezug, kein Pitch" },
                { order: 3, channel: "task", action: "Call Task, falls keine Reaktion nach 7 Tagen" },
                { order: 4, channel: "task", action: "Follow-up-Entscheidung durch Vertrieb" },
              ]
            : [
                { order: 1, channel: "task", action: "Research-Review durch Vertrieb" },
                { order: 2, channel: "phone", action: "Anruf Zentrale — Permission für E-Mail einholen" },
                { order: 3, channel: "email", action: "E-Mail NUR nach dokumentierter Permission (Gate)" },
                { order: 4, channel: "task", action: "Follow-up-Task nach Gesprächsausgang" },
              ],
      },
      drafts: [
        {
          channel: "linkedin",
          whyNow: `${openJobs} offene Stellen + wachsendes Projektgeschäft`,
          painRef: "internal-handover",
          recommendedAction: "Connect",
          message:
            `Hallo ${gfName.split(" ")[0]} ${gfName.split(" ")[1]}, ich bin über Ihre offenen Stellen auf ${name} gestoßen. ` +
            `Wenn parallel zu neuen Projekten auch neue Leute an Bord kommen, wird die Übergabe zwischen Anfrage, Kalkulation und Montage schnell zum Engpass. ` +
            `Genau dafür bauen wir Systeme für Betriebe wie Ihren — kein Tool-Pitch, mich interessiert erst mal, wie Sie das heute lösen.`,
        },
        ...(hasInstagram
          ? [
              {
                channel: "instagram" as const,
                whyNow: "Aktiver Projekt-Account, inhabergeführt",
                painRef: "missing-order-status" as PainCatalogId,
                recommendedAction: "Erst 2–3 echte Interaktionen, dann DM (manuell)",
                message:
                  `Starke Einblicke in eure Projekte! Eine Frage aus Neugier: Wenn mehrere Baustellen parallel laufen — ` +
                  `woher wisst ihr im Büro, wo jedes Projekt gerade steht? Wir arbeiten mit Betrieben aus der Region genau an dieser Transparenz.`,
              },
            ]
          : []),
        {
          channel: "email",
          whyNow: "NUR nach dokumentierter Permission versendbar (§ 7 UWG Gate)",
          painRef: "post-calculation",
          recommendedAction: "Entwurf für den Fall einer Permission / Bestandskundenausnahme",
          message:
            `Guten Tag ${gfName},\n\nvielen Dank für das Gespräch. Wie besprochen kurz zusammengefasst, worum es geht: ` +
            `Betriebe wie ${name} verlieren Marge selten in der Fertigung, sondern zwischen Auftrag, Zeiten und Nachkalkulation. ` +
            `Wir machen diese Kette sichtbar — vom Anfrageeingang bis zur Rechnung.\n\n` +
            `Wenn Sie mögen, zeige ich Ihnen in 20 Minuten an einem Ihrer letzten Projekte, wie das aussieht.\n\nBeste Grüße`,
        },
      ],
    };
  }
}
