# HK Outbound OS — Architektur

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

## Schichten

```
app/                    Next.js App Router (UI + API-Routen)
  └─ spricht nur mit …
lib/db/ (Store)         Interface; MemoryStore (V1-Default) | SupabaseStore (V1.1)
lib/research/           ResearchProvider-Interface; Mock- und Claude-Implementierung
lib/scoring/            HK Lead Score: Gewichte 30/25/20/15/10, Schwelle 65, Prio A/B/C
lib/pain-engine/        Pain-Katalog (15 Einträge) + Ranking-Regeln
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
