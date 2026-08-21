# Implementierungsplan

## V1 — „Lead rein → fertiger Sales Case raus“ ✅ (Foundation in diesem Stand)

Ziel: Eine Domain eingeben und einen vollständig recherchierten, priorisierten Sales
Case zurückbekommen — mit Human Approval als einzigem Weg nach draußen.

**Umgesetzt:**

- [x] Projekt-Scaffold (Next.js 15, TypeScript strict, App Router, eigenes CSS-Designsystem)
- [x] Domain-Typen mit Hypothese/Evidenz/Confidence/Quelle als Pflichtstruktur (`lib/types.ts`)
- [x] Research-Pipeline: Domain → RawResearch → deterministische Assemblierung (`lib/research/engine.ts`)
- [x] Provider-Architektur: MockResearchProvider (Default) + ClaudeResearchProvider (Web Search, aktiv per `ANTHROPIC_API_KEY`)
- [x] HK Lead Score 30/25/20/15/10, Schwelle 65, Prio A/B/C (`lib/scoring/icp.ts`)
- [x] Pain-Katalog mit 15 Prozess-Pains + Top-3-Ranking (`lib/pain-engine/`)
- [x] Global Suppression (contact/company/domain, kanalübergreifend, ohne Override) — blockt auch schon die Recherche
- [x] § 7 UWG E-Mail-Gate: `email_status` + Rechtsgrundlage (legal_basis/source/date/proof), technisch erzwungen in Code und DB-Schema
- [x] UI: Dashboard, Accounts, Account-Detail (Why this company / Bottlenecks / Angle / Score / Kanalplan / Drafts), Contacts, Research, Outreach-Review, Tasks, Suppression, Settings
- [x] Human-Approval-Flow: draft → approved → sent_manually (Copy-Button, kein Autoversand)
- [x] Postgres/Supabase-Schema inkl. V2/V3-Tabellen (`database/schema.sql`)
- [x] Reply-Engine als Vertrag/Heuristik (Vorschau unter `/inbox`)
- [x] CRM-Adapter-Interface (Noop-Implementierung)

**HK Proof-Outbound (zweite Iteration, ebenfalls umgesetzt):**

- [x] Trigger Radar: 13-Trigger-Katalog, Why-now-Gate (Score ≥ 65 UND Trigger ≥ 60), Beobachtungsliste, `/triggers`
- [x] Process X-Ray Generator: öffentliche Analyse-Seite `/x-ray/[domain]` mit Leaks + Confidence, Prozess-Skizze mit Firmenname, Hypothesen-Disclaimer
- [x] „Correct our AI“: Antwort-Buttons auf der X-Ray-Seite → Feedback + automatischer Sales Task
- [x] € Process Leak: interaktiver Rechner mit ASSUMPTION/SOURCE/CALCULATION/CONFIDENCE, ±25 % Unsicherheitsband
- [x] Personalisierte Mini-Demo `/demo/[domain]` („We already built it“, klar markierte Demo-Daten)
- [x] Play-Learning-System: Play = Trigger+Pain+CTA+Kanal, erklärbare Score-Formel, Verdicts amplify/observe/retire, `/plays`
- [x] Schema-Erweiterung: `triggers`, `xray_feedback`, `plays`, `play_outcomes`

**V1.1 (nächste Schritte, klein):**

- [ ] `SupabaseStore` gegen `database/schema.sql` implementieren (Store-Interface steht)
- [ ] Auth (Supabase Auth, Team-Login) — vor jedem Deployment außerhalb localhost
- [ ] Kontakt-Detail: E-Mail-Status + Rechtsgrundlage im UI pflegen (heute nur im Datenmodell)
- [ ] Claude-Provider: Retry/Timeout, Antwort-Validierung (z. B. zod), Kosten-Logging
- [ ] Unit-Tests für Scoring, Suppression, E-Mail-Gate, Reply-Klassifikation (reine Funktionen, bewusst testbar geschnitten)

## V2 — Sequenzen + Inbox + Follow-ups

- Play-Zähler automatisch fortschreiben: jeder Touch/Reply/Termin bucht auf sein Play
  (`play_outcomes`); die Seed-Zahlen unter `/plays` entfallen
- Audit Interaction Rate messen: X-Ray-Aufrufe und Rechner-Nutzung je Account (ohne
  Tracking-Pixel — serverseitige Zugriffe auf die eigene Seite)
- CTA-Leiter in Sequenzen abbilden (Touch 1: „Soll ich Ihnen die drei Stellen
  schicken?“ → … → erst zuletzt der Termin)
- 60-Sekunden-Teardown-Tasks für Score-85+-Leads: Talking-Point-Skript statt
  automatischer Nachricht

- Sequenz-Generator aus Channel-Plan (Tabellen `sequences`/`touches` existieren)
- Jeder Touch prüft vor „ready“: Suppression, E-Mail-Gate, Reply-Status
- Reply Intelligence mit Claude (Heuristik bleibt Fallback + Testreferenz):
  positive → Terminvorschlag · question → Antwortentwurf+Task · timing → Follow-up-Datum ·
  not_interested → Stop · unsubscribe → Global Suppression
- E-Mail-Provider-Adapter (eigenes Interface, kein Lock-in auf Gmail/Microsoft/SMTP);
  Versand weiterhin nur durch das Gate
- Inbox-UI mit Antwort-Zuordnung

## V3 — HubSpot + Analytics + Team-Workflows

- HubSpotAdapter (Companies/Contacts/Deals/Tasks, Activity-Sync über `external_refs`)
- Outbound Analytics: Reply-Rate je Kanal/Archetyp/Pain, Zeit bis Termin
- Mehrbenutzer: Zuweisungen, Rollen, Aktivitäts-Log

## V4 — Learning Engine

Welche Pain-Hypothese → welcher Entscheider → welcher Hook → welcher Kanal
→ Antwort → Termin → Verkauf?

Die Datenbasis entsteht ab V1: Drafts tragen `pain_ref` + Kanal + Status, Replies tragen
Intent — die Kette ist von Anfang an auswertbar. V4 speist die Ergebnisse zurück in
Score-Gewichte, Pain-Priorisierung und Kanalwahl je Archetyp.

## Bewusste Nicht-Ziele (alle Versionen)

- Kein LinkedIn-/Instagram-Bot (kein Scraping, keine Auto-Connects/-Nachrichten)
- Kein E-Mail-Kaltversand ohne dokumentierte Rechtsgrundlage (§ 7 UWG)
- Kein Override für Suppression-Einträge
- Keine „KI-Automatisierung“ als Verkaufsargument in Drafts — der Angle ist immer
  Prozess-Transparenz zwischen Auftrag, Ausführung, Kosten und Rechnung
