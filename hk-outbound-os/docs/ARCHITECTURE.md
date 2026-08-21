# HK Outbound OS — Architektur

> **Oberste Produktregel (Nordstern):** The system must never optimize for outreach
> volume. It must optimize for the probability of creating qualified revenue from the
> smallest number of high-quality account actions.

## Vier Engines, nicht 25 Features

Die Oberfläche hat viele Module — im Backend hängt alles unter vier Engines. Neue
Funktionalität wird immer einer dieser Engines zugeordnet, nie daneben gebaut:

```
01 — INTELLIGENCE ENGINE    Company → Fit → Signals → People → Pain
    lib/research/  lib/scoring/  lib/pain-engine/  lib/triggers/  (Facts, Evidence)
02 — ORCHESTRATION ENGINE   Who → Why Now → Channel → Angle → Action
    lib/state/  lib/nba/  lib/sequencing (V2)  lib/qa/  (Kanalplan, NBA, QA-Gate)
03 — CONVERSION ENGINE      Reply → Meeting → Discovery → Proposal
    lib/reply-engine/  (V2/V3: Meeting Prep, Discovery Capture, Objections)
04 — LEARNING ENGINE        Outcome → Attribution → Pattern → Improve
    lib/plays/  (Revenue Outcomes, Loss Intelligence, Experimente)
```

**Account Brain** (`lib/brain/account-brain.ts`) ist das Herzstück zwischen den
Engines: Jedes Unternehmen hat genau ein dauerhaftes Brain. Claude und jede Engine
arbeiten nie direkt mit zehn Tabellen, sondern stellen immer dieselbe Frage —
„Was wissen wir aktuell über diesen Account?“ — und bekommen dieses Objekt
(`brainToPrompt()` erzeugt die kanonische Text-Repräsentation für LLM-Aufrufe).
Es trennt strikt: VERIFIED FACTS · ESTIMATES · HYPOTHESES · OPEN QUESTIONS ·
MEMORY (inkl. Do-not-claim und abgelehnter Annahmen).

**Lifecycle State Machine** (`lib/state/machine.ts`): DISCOVERED → RESEARCHED →
WATCHING → TRIGGERED → OUTREACH READY → CONTACTED → ENGAGED → … → CLOSED WON,
plus Seitenzustände (DISQUALIFIED, SUPPRESSED, NOT NOW, CLOSED LOST). In V1 wird
der Zustand deterministisch aus den Daten abgeleitet: Fit 94 / Timing 31 ⇒
WATCHING; neues Signal hebt Timing ⇒ TRIGGERED und der Account erscheint beim
Vertrieb.

**Vier Scores statt einer Zahl** (`lib/scoring/opportunity.ts`): FIT · PAIN ·
TIMING · CONTACTABILITY → Opportunity Score (gewichtet, deterministisch, erklärbar).

## Grundidee

Ein zentraler **Intelligence Layer**, drei Ausgänge. LinkedIn, Instagram und E-Mail sind
keine eigenen Automationen, sondern Ausgabekanäle desselben Systems:

```
ÖFFENTLICHE FIRMENDATEN
        ↓
RESEARCH ENGINE          lib/research/   (Provider: Mock | Claude)
        ↓
ICP + PROCESS SCORE      lib/scoring/    (deterministisch, KI-frei)
        ↓
PAIN-HYPOTHESEN          lib/pain-engine/ (Katalog mit 15 Prozess-Pains)
        ↓
ENTSCHEIDER              contacts (+ § 7 UWG E-Mail-Status)
        ↓
CHANNEL ENGINE           channel_plans (Archetyp-basiert, keine starre Sequenz)
        ↓
PERSONALISIERTE DRAFTS   messages (draft → approved → sent_manually)
        ↓
HUMAN APPROVAL           /outreach  (Copy → selbst senden → Mark as sent)
        ↓
REPLY ENGINE (V2)        lib/reply-engine/ (positive/question/timing/no/unsubscribe)
        ↓
FOLLOW-UP / TERMIN       tasks
        ↓
HUBSPOT (V3)             lib/crm/ (Adapter)
        ↓
OUTBOUND ANALYTICS (V3/V4)
```

Querschnitt über alles: **Compliance** (`lib/compliance/`) — Global Suppression und
E-Mail-Gate werden an jeder Stelle geprüft, die Outreach vorbereitet oder freigibt.

## HK Proof-Outbound

Die Methode über dem System: Wir gewinnen nicht durch mehr Nachrichten, sondern durch
weniger Kontakte mit mehr Beweis. Vier Bausteine setzen das um:

1. **Trigger Radar** (`lib/triggers/`, `/triggers`) — Outreach nur bei einem Why-now.
   13 produktspezifische Trigger (Disponent gesucht, kaufmännische Stelle, neue
   Niederlassung, neuer GF, ERP-Projekt, …). Ohne Trigger mit Relevanz ≥ 60 bleibt
   ein Account auf Beobachtung — egal wie gut der Score ist. Das Gate ist Code
   (`outreachUnlocked` in `lib/research/engine.ts`): Score ≥ 65 **und** Why-now.
2. **Process X-Ray** (`lib/xray/`, öffentlich unter `/x-ray/[domain]`) — statt Cold
   Mail bekommt der Empfänger einen Link auf seine Mini-Analyse: öffentlich erkennbare
   Struktur, 3 mögliche Prozesslecks mit Confidence-Balken und „Warum wir das
   vermuten“, der Hypothesen-Disclaimer, sein Ablauf als Skizze mit seinem Firmennamen,
   der interaktive €-Process-Leak-Rechner (ASSUMPTION/SOURCE/CALCULATION/CONFIDENCE,
   alle Werte korrigierbar) und der „Correct our AI“-Antwortblock. Jede Antwort — auch
   „trifft alles nicht zu“ — erzeugt einen Sales Task: ab da existiert Kommunikation.
3. **Personalisierte Mini-Demo** (öffentlich unter `/demo/[domain]`) — „We already
   built it“: ein Operations-Dashboard mit dem Namen des Zielunternehmens und klar
   gekennzeichneten Demo-Daten (laufende Aufträge, gefährdet, Soll/Ist,
   Zeitüberschreitungs-Warnung). Der Empfänger sieht sein Unternehmen im Produkt.
4. **Play-Learning-System** (`lib/plays/`, `/plays`) — ein Play ist die Kombination
   Trigger + Pain + CTA + Kanal. Play Score (erklärbare Formel aus Reply-, Positive-
   und Meeting-Rate, Mindeststichprobe 25) sortiert schlechte Plays automatisch aus
   („Aussortiert“) und verstärkt gute. V1 hält die Zähler manuell/Seed; V2 schreibt
   sie aus Touches und Reply-Klassifikation fort.

Die öffentlichen Seiten liegen in der Route-Group `app/(public)` (ohne interne
Navigation, eigenes Layout); die interne App in `app/(app)` mit Sidebar.

## Schichten

```
app/                    Next.js App Router (UI + API-Routen)
  └─ spricht nur mit …
lib/db/ (Store)         Interface; MemoryStore (V1-Default) | SupabaseStore (V1.1)
lib/research/           ResearchProvider-Interface; Mock- und Claude-Implementierung
lib/scoring/            HK Lead Score: Gewichte 30/25/20/15/10, Schwelle 65, Prio A/B/C
lib/pain-engine/        Pain-Katalog (15 Einträge) + Ranking-Regeln
lib/triggers/           Why-now-Katalog (13 Trigger) für das Trigger Radar
lib/xray/               Process X-Ray: Leak-Aufbereitung + €-Leak-Rechner
lib/plays/              Play-Learning: Score-Formel + Verdicts (amplify/observe/retire)
lib/brain/              Account Brain: eine Sicht auf alles Wissen + brainToPrompt()
lib/state/              Lifecycle State Machine (abgeleitet in V1, persistiert ab V2)
lib/nba/                Next-Best-Action Engine (Today-Liste, SLA für positive Replies)
lib/qa/                 Message QA + Creepy Score (blockiert Freigabe bei reject)
lib/compliance/         Suppression (contact/company/domain) + § 7 UWG E-Mail-Gate
lib/reply-engine/       Reply-Klassifikation (V2; Heuristik als Vertrag/Fallback)
lib/crm/                CrmAdapter-Interface (HubSpot in V3; Noop bis dahin)
database/schema.sql     Postgres/Supabase-Schema inkl. Compliance-Constraints
```

**Adapter-Prinzip:** Kein Modul spricht direkt mit Supabase, HubSpot, Gmail/Microsoft
oder einer Enrichment-API. Alles Externe läuft über Interfaces (`Store`, `ResearchProvider`,
`CrmAdapter`, später `EmailProvider`), die per Env-Variable aktiviert werden. Dadurch ist
die App ohne jede Konfiguration lauffähig (Mock + In-Memory) und Provider sind austauschbar.

**Deterministisch vs. KI:** Claude liefert Recherche-Rohdaten (`RawResearch`). Alles,
was reproduzierbar sein muss — Score-Aggregation, Prioritäten, Pain-Ranking (Top 3),
Schwellenwerte, Task-Erzeugung — passiert deterministisch in `lib/research/engine.ts`
und `lib/scoring/icp.ts`. So bleiben Scores testbar und vergleichbar.

## Application Routes

| Route | Modul | Inhalt |
|---|---|---|
| `/dashboard` | 1 Dashboard | KPIs, Top-Accounts, nächste Schritte, Compliance-Status |
| `/accounts` | 2 Accounts | Alle Accounts, sortiert nach Score; Schwelle 65 sichtbar |
| `/accounts/[id]` | 2 Accounts | Sales Case: Why this company, Score-Breakdown, Top-3 Pains, Entscheider, Angle, Kanalplan, Drafts |
| `/contacts` | 3 Contacts | Kontakte mit Kanälen, E-Mail-Status und Live-Gate-Anzeige |
| `/research` | 4 Research | Domain-Intake (V1-Kernflow) + Pain-Katalog |
| `/triggers` | Trigger Radar | Why-now-Ereignisse, Beobachtungsliste, Trigger-Katalog |
| `/plays` | Play-Learning | Play-Ranking mit Score + KPI-Leiter |
| `/x-ray/[domain]` | öffentlich | Process X-Ray für den Empfänger (Leaks, Skizze, €-Rechner, Correct our AI) |
| `/demo/[domain]` | öffentlich | Personalisierte Mini-Demo („We already built it“, Demo-Daten) |
| `/outreach` | 7 Outreach | Draft-Review: Freigeben / Verwerfen / Copy / Mark as sent |
| `/inbox` | — (V2) | Reply-Intelligence-Vorschau |
| `/tasks` | 8 Tasks | Sales Tasks (offen/erledigt) |
| `/sequences` | — (V2) | Platzhalter mit V2-Scope |
| `/analytics` | — (V3) | Platzhalter mit V3/V4-Scope |
| `/suppression` | 9 Suppression | Global Suppression: Liste + Block hinzufügen |
| `/settings` | 10 Settings | Integrations-Status, Score-Gewichte, feste Leitplanken |

### API-Routen

| Route | Methode | Funktion |
|---|---|---|
| `/api/research` | POST | `{domain}` → Suppression-Check → Pipeline → gespeicherter Sales Case |
| `/api/outreach/[id]` | PATCH | Draft-Status (approved/rejected/sent_manually) |
| `/api/tasks/[id]` | PATCH | Task-Status |
| `/api/suppression` | POST/DELETE | Suppression-Einträge (DELETE nur für Tippfehler-Korrektur) |
| `/api/xray/[domain]/feedback` | POST | „Correct our AI“-Antwort → XrayFeedback + Sales Task |

## Komponenten-Architektur

```
components/
  shell/Sidebar.tsx            Navigation (3 Gruppen: Intelligence / Execution / Steuerung)
  ui/ScoreRing.tsx             SVG-Ring, Farbe nach Schwelle (80+/65+/darunter)
  ui/Pills.tsx                 PriorityPill, EmailStatusPill, ChannelPill
  accounts/PainList.tsx        Top-3-Hypothesen — erzwingt Hypothese+Evidenz+Quelle im UI
  outreach/DraftActions.tsx    Human-Approval (client): Copy / Freigeben / Verwerfen / Mark as sent
  research/ResearchForm.tsx    Domain-Intake (client)
  suppression/SuppressionForm.tsx  Block Type contact/company/domain (client)
  tasks/TaskToggle.tsx         Task-Status (client)
```

Server Components lesen direkt aus dem Store; Client Components sind auf die vier
interaktiven Formulare/Buttons beschränkt und sprechen die API-Routen an.

## Datenmodell (Kurzfassung)

Kern: `companies`, `contacts`, `research_signals`, `scores`, `pain_hypotheses`,
`sales_angles`, `channel_plans`, `messages` (V1-Drafts), `sequences`+`touches` (V2),
`replies` (V2), `tasks`, `suppression`, `external_refs` (Adapter-Verknüpfungen).

Zwei Constraints tragen die Compliance auf DB-Ebene:

- `contacts.email_needs_legal_basis` — versandfähiger E-Mail-Status ohne vollständige
  Rechtsgrundlage ist unmöglich.
- `pain_hypotheses` — confidence 0–100 Pflicht, source-Shape Pflicht, unique rank 1–3
  pro Unternehmen.

Details: [`../database/schema.sql`](../database/schema.sql).

## Warum kein LinkedIn-Bot

LinkedIn untersagt Drittanbieter-Automatisierung (Scraping, automatische Connects/
Nachrichten) ausdrücklich; Konsequenz können Account-Einschränkungen sein. Das System
automatisiert deshalb das **Denken** (Research, Priorisierung, Texte, Aufgaben) und
liefert dem Vertrieb fertige Vorlagen mit „Copy“ + „Mark as sent“ — der Account selbst
wird nie automatisiert.
