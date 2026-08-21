# HK Outbound OS

Internes Research-first Outbound-System für den Vertrieb unserer Prozessautomatisierung
an industrielle und handwerkliche Mittelständler.

**Das ist kein Massen-Mailing- oder LinkedIn-Automatisierungs-Tool.** Das System
recherchiert Unternehmen aus öffentlichen Quellen, bewertet ihren Fit (HK Lead Score
0–100), leitet belegte Pain-Hypothesen ab und bereitet personalisierte Nachrichten vor —
die ein Mensch freigibt und selbst versendet.

```
Domain → Research → Profil → Signale → ICP Score → Top-3 Pains (mit Confidence)
       → Entscheider → Sales Angle → Kanalplan → Drafts (LinkedIn/Instagram/E-Mail)
       → Human Approval
```

**Methode: HK Proof-Outbound.** Weniger Kontakte, mehr Beweis:

```
ICP FILTER → TRIGGER RADAR (nur mit Why-now) → PROCESS X-RAY (/x-ray/<domain>)
→ PERSONALIZED DEMO (/demo/<domain>) → MICRO CTA („Correct our AI“)
→ REPLY → DIAGNOSE → MEETING → PLAY-LEARNING (Trigger+Pain+CTA+Kanal → Score)
```

## Quickstart

```bash
npm install
npm run dev        # http://localhost:3000
```

Ohne Konfiguration läuft die App im **Mock-Modus**: In-Memory-Store mit Seed-Accounts,
deterministische Demo-Recherche (Quellen tragen ein `mock:`-Präfix). Für echte Recherche
und Persistenz:

| Env-Variable | Wirkung |
|---|---|
| `ANTHROPIC_API_KEY` | Research Engine nutzt Claude (Web Search, nur öffentliche Quellen) |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | Postgres statt In-Memory (Schema: `database/schema.sql`) |
| `HUBSPOT_ACCESS_TOKEN` | HubSpot-Sync (V3, Adapter vorbereitet) |

Siehe `.env.example`.

## Feste Leitplanken

1. **Keine LinkedIn-/Instagram-Automatisierung.** Kein Scraping, keine automatischen
   Connects/Likes/Nachrichten. Das System liefert Copy-Vorlagen + „Mark as sent“.
2. **§ 7 UWG technisch erzwungen.** E-Mail-Versand nur bei `email_status` ∈
   {permission_obtained, existing_customer_exception, inbound} **und** vollständiger
   Rechtsgrundlage (legal_basis, source, date, proof) — geprüft im Code
   (`lib/compliance/email-gate.ts`) und per DB-Constraint (`database/schema.sql`).
3. **Global Suppression ohne Override.** Opt-outs gelten kanalübergreifend auf
   Kontakt-, Firmen- oder Domain-Ebene; gesperrte Domains werden nicht einmal recherchiert.
4. **Vermutungen nie als Fakten.** Jede Pain-Hypothese trägt hypothesis, evidence,
   confidence und source — im Datenmodell verpflichtend.
5. **Human Approval.** Keine Nachricht verlässt das System ohne Freigabe.

## Dokumentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Systemarchitektur, Routen, Komponenten, Datenfluss
- [`docs/V1-PLAN.md`](docs/V1-PLAN.md) — Implementierungsplan V1–V4
- [`database/schema.sql`](database/schema.sql) — Postgres/Supabase-Schema

## Kommandos

```bash
npm run dev         # Dev-Server
npm run build       # Produktions-Build
npm run start       # Produktions-Server
npm run typecheck   # TypeScript-Check
```
