-- ===========================================================================
-- HK Outbound OS — Postgres/Supabase Schema (V1, vorbereitet für V2/V3)
-- ===========================================================================
-- Prinzipien:
--   * Abgeleitetes Wissen ist NIE ein Fakt: pain_hypotheses trägt immer
--     hypothesis / evidence / confidence / source.
--   * E-Mail-Versand ist datenbankseitig gesperrt, solange email_status und
--     Rechtsgrundlage (§ 7 UWG) nicht vollständig sind (CHECK-Constraint).
--   * Suppression ist global und kanalübergreifend; es gibt kein Override-Feld.
--   * Externe Systeme (HubSpot, E-Mail-Provider, Enrichment) koppeln über
--     external_refs an — nie über Spalten in den Kerntabellen.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type company_kind as enum ('industrial', 'craft', 'service', 'unknown');
create type business_model as enum ('project', 'recurring', 'mixed', 'unknown');
create type research_status as enum ('none', 'running', 'done', 'failed');
create type signal_type as enum ('hiring', 'growth', 'digitalization', 'process', 'social', 'other');
create type priority as enum ('A', 'B', 'C');
create type channel as enum ('linkedin', 'instagram', 'email', 'phone');

-- § 7 UWG: Versand nur bei permission_obtained / existing_customer_exception / inbound
create type email_status as enum (
  'unknown',
  'permission_obtained',
  'existing_customer_exception',
  'inbound',
  'blocked'
);

create type draft_status as enum ('draft', 'approved', 'rejected', 'sent_manually');
create type task_status as enum ('open', 'done', 'snoozed');
create type suppression_scope as enum ('contact', 'company', 'domain');
create type reply_intent as enum ('positive', 'question', 'timing', 'not_interested', 'unsubscribe');
create type sequence_status as enum ('draft', 'active', 'paused', 'stopped', 'completed');
create type touch_status as enum ('planned', 'ready', 'done', 'skipped', 'blocked');

-- ---------------------------------------------------------------------------
-- Kern: Unternehmen
-- ---------------------------------------------------------------------------

create table companies (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique,
  name text not null,
  kind company_kind not null default 'unknown',
  business_model business_model not null default 'unknown',
  employee_estimate int,
  city text,
  locations text[] not null default '{}',
  summary text not null default '',
  known_systems text[] not null default '{}',
  social_channels jsonb not null default '[]', -- [{channel, url, active}]
  research_status research_status not null default 'none',
  researched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index companies_domain_idx on companies (domain);

-- ---------------------------------------------------------------------------
-- Recherche: Signale
-- ---------------------------------------------------------------------------

create table research_signals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  type signal_type not null,
  title text not null,
  detail text not null,
  -- Quelle ist Pflicht: {ref, excerpt, retrieved_at}
  source jsonb not null,
  created_at timestamptz not null default now(),
  constraint signal_source_shape check (source ? 'ref' and source ? 'retrievedAt')
);

create index research_signals_company_idx on research_signals (company_id);

-- ---------------------------------------------------------------------------
-- Scoring (HK Lead Score, 0–100; Schwelle 65 für Vertriebsaktivität)
-- ---------------------------------------------------------------------------

create table scores (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  total int not null check (total between 0 and 100),
  priority priority not null,
  -- [{dimension, points, max, rationale}] — Gewichte: 30/25/20/15/10
  breakdown jsonb not null,
  scored_at timestamptz not null default now()
);

create index scores_company_idx on scores (company_id, scored_at desc);

-- ---------------------------------------------------------------------------
-- Pain-Hypothesen (nie Fakten!)
-- ---------------------------------------------------------------------------

create table pain_hypotheses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  catalog_id text not null, -- z. B. 'internal-handover' (lib/pain-engine/catalog.ts)
  hypothesis text not null,
  evidence text not null,
  confidence int not null check (confidence between 0 and 100),
  source jsonb not null,
  rank int not null check (rank between 1 and 3),
  created_at timestamptz not null default now(),
  constraint pain_source_shape check (source ? 'ref' and source ? 'retrievedAt'),
  unique (company_id, rank)
);

-- ---------------------------------------------------------------------------
-- Kontakte / Entscheider (inkl. § 7 UWG E-Mail-Gate)
-- ---------------------------------------------------------------------------

create table contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  name text not null,
  role text not null default '',
  -- Buying Committee: Wer leidet, wer entscheidet, wer beeinflusst?
  persona text not null default 'other', -- ceo | commercial | operations | backoffice | it | other
  decision_power text not null default 'medium' check (decision_power in ('high', 'medium', 'low')),
  pain_influence text not null default 'medium' check (pain_influence in ('very_high', 'high', 'medium', 'low')),
  cares_about text[] not null default '{}',
  insight_question text not null default '',
  is_decision_maker boolean not null default false,
  channels jsonb not null default '[]', -- [{channel, handle, active}]
  email text,
  email_status email_status not null default 'unknown',
  -- Rechtsgrundlage: {legal_basis, source, date, proof} — alle vier Pflicht,
  -- sobald email_status Versand erlauben soll.
  email_legal_basis jsonb,
  source jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Technische Durchsetzung von § 7 UWG: ein versandfähiger Status ohne
  -- vollständige Rechtsgrundlage ist auf Datenbankebene unmöglich.
  constraint email_needs_legal_basis check (
    email_status in ('unknown', 'blocked')
    or (
      email_legal_basis is not null
      and email_legal_basis ? 'legal_basis'
      and email_legal_basis ? 'source'
      and email_legal_basis ? 'date'
      and email_legal_basis ? 'proof'
    )
  )
);

create index contacts_company_idx on contacts (company_id);

-- ---------------------------------------------------------------------------
-- Sales Angle + Kanalplan
-- ---------------------------------------------------------------------------

create table sales_angles (
  company_id uuid primary key references companies (id) on delete cascade,
  headline text not null,
  avoid text not null,
  angle text not null,
  created_at timestamptz not null default now()
);

create table channel_plans (
  company_id uuid primary key references companies (id) on delete cascade,
  archetype text not null,
  rationale text not null,
  steps jsonb not null, -- [{order, channel|'task', action}]
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Outreach: Sequenzen, Touches, Nachrichten (V2), Entwürfe (V1)
-- ---------------------------------------------------------------------------

create table sequences (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  contact_id uuid references contacts (id) on delete set null,
  name text not null,
  status sequence_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table touches (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references sequences (id) on delete cascade,
  step_order int not null,
  channel channel not null,
  action text not null,
  status touch_status not null default 'planned',
  due_at timestamptz,
  done_at timestamptz,
  unique (sequence_id, step_order)
);

-- V1: Entwürfe mit Human-Approval. "Senden" heißt in V1 immer: ein Mensch
-- kopiert die Nachricht und verschickt sie selbst (mark as sent).
create table messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  contact_id uuid references contacts (id) on delete set null,
  touch_id uuid references touches (id) on delete set null,
  channel channel not null,
  why_now text not null default '',
  pain_ref text, -- catalog_id
  recommended_action text not null default '',
  body text not null,
  status draft_status not null default 'draft',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create index messages_company_idx on messages (company_id);
create index messages_status_idx on messages (status);

-- ---------------------------------------------------------------------------
-- Replies (V2: Reply Intelligence)
-- ---------------------------------------------------------------------------

create table replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references messages (id) on delete set null,
  contact_id uuid references contacts (id) on delete set null,
  company_id uuid references companies (id) on delete set null,
  channel channel not null,
  body text not null,
  intent reply_intent,
  intent_confidence int check (intent_confidence between 0 and 100),
  next_action text,
  follow_up_at timestamptz,
  received_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------

create table tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies (id) on delete cascade,
  contact_id uuid references contacts (id) on delete set null,
  title text not null,
  detail text not null default '',
  due_at timestamptz,
  status task_status not null default 'open',
  created_at timestamptz not null default now()
);

create index tasks_status_idx on tasks (status, due_at);

-- ---------------------------------------------------------------------------
-- Global Suppression (kanalübergreifend, ohne Override)
-- ---------------------------------------------------------------------------

create table suppression (
  id uuid primary key default gen_random_uuid(),
  scope suppression_scope not null,
  -- contact_id::text, company_id::text oder normalisierte Domain
  value text not null,
  reason text not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  unique (scope, value)
);

create index suppression_value_idx on suppression (value);

-- ---------------------------------------------------------------------------
-- Externe Referenzen (HubSpot, E-Mail-Provider, Enrichment) — Adapter-Muster
-- ---------------------------------------------------------------------------

create table external_refs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null, -- 'company' | 'contact' | 'message' | 'task'
  entity_id uuid not null,
  system text not null,      -- 'hubspot' | 'gmail' | 'ms365' | ...
  external_id text not null,
  synced_at timestamptz,
  unique (system, entity_type, entity_id)
);

-- ---------------------------------------------------------------------------
-- updated_at-Trigger
-- ---------------------------------------------------------------------------

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger companies_updated_at before update on companies
  for each row execute function set_updated_at();
create trigger contacts_updated_at before update on contacts
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Hinweis Supabase RLS: internes Tool → RLS aktivieren und auf authentifizierte
-- Teammitglieder beschränken; Service-Role nur serverseitig verwenden.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Trigger Radar — Why-now-Ereignisse (Outreach nur mit Trigger)
-- ---------------------------------------------------------------------------

create table triggers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  trigger_id text not null, -- Katalog-ID, z. B. 'hiring-commercial' (lib/triggers/catalog.ts)
  title text not null,
  detail text not null default '',
  detected_at timestamptz not null,
  relevance int not null check (relevance between 0 and 100),
  angle text not null default '',
  source jsonb not null,
  created_at timestamptz not null default now(),
  constraint trigger_source_shape check (source ? 'ref' and source ? 'retrievedAt')
);

create index triggers_company_idx on triggers (company_id, relevance desc);

-- ---------------------------------------------------------------------------
-- Process X-Ray — „Correct our AI“-Feedback von der öffentlichen Analyse-Seite
-- ---------------------------------------------------------------------------

create table xray_feedback (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  -- Pain-Katalog-ID oder 'none' („trifft alles nicht zu“)
  choice text not null,
  -- Stimmt / Teilweise / Stimmt nicht
  verdict text not null default 'confirmed' check (verdict in ('confirmed', 'partial', 'rejected')),
  created_at timestamptz not null default now()
);

create index xray_feedback_company_idx on xray_feedback (company_id);

-- ---------------------------------------------------------------------------
-- Play-Learning-System — Trigger + Pain + CTA + Kanal → gemessene Wirkung
-- ---------------------------------------------------------------------------

-- Ein Play ist der VOLLE Schlüssel: Industry + Trigger + Persona + Pain +
-- Angle + Proof + Kanal + CTA. Performance wird bis Revenue gemessen.
create table plays (
  id uuid primary key default gen_random_uuid(),
  industry text,
  trigger_id text,           -- Katalog-ID oder null (Vergleichsgruppe ohne Trigger)
  persona text,              -- ceo | commercial | operations | backoffice | it | other
  pain_id text,              -- Pain-Katalog-ID oder null
  angle text,
  proof text,                -- Referenz auf proof_assets
  cta text not null,
  channel channel not null,
  created_at timestamptz not null default now(),
  unique (industry, trigger_id, persona, pain_id, angle, proof, cta, channel)
);

-- Echte, belegbare Beweise (Cases, Zahlen, Demo-Ausschnitte) je Pain-Typ.
create table proof_assets (
  id text primary key,       -- z. B. 'case_werkzeugbau_02'
  pain_type text not null,
  title text not null,
  claim text not null,       -- nur belegbare Aussagen
  recommended_use text[] not null default '{}', -- email | call | meeting
  created_at timestamptz not null default now()
);

-- Einzelereignisse je Play; Zählerstände (contacts/replies/meetings) werden
-- daraus aggregiert. V2 schreibt hier automatisch aus Touches und Replies.
create table play_outcomes (
  id uuid primary key default gen_random_uuid(),
  play_id uuid not null references plays (id) on delete cascade,
  company_id uuid references companies (id) on delete set null,
  kind text not null check (kind in ('contacted', 'reply', 'positive_reply', 'meeting', 'opportunity', 'closed')),
  occurred_at timestamptz not null default now()
);

create index play_outcomes_play_idx on play_outcomes (play_id, kind);

-- ---------------------------------------------------------------------------
-- Wissensebenen: Facts mit Data Confidence (verified / estimate / hypothesis)
-- ---------------------------------------------------------------------------

create type fact_kind as enum ('verified', 'estimate', 'hypothesis');

create table facts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  label text not null,
  value text not null,
  kind fact_kind not null,
  confidence int not null check (confidence between 0 and 100),
  source jsonb not null,
  observed_at timestamptz not null default now(),
  constraint fact_source_shape check (source ? 'ref' and source ? 'retrievedAt')
);

create index facts_company_idx on facts (company_id, kind);

-- ---------------------------------------------------------------------------
-- Lifecycle State Machine (persistierte Übergänge ab V2; V1 leitet ab)
-- ---------------------------------------------------------------------------

create type lifecycle_state as enum (
  'discovered', 'researched', 'disqualified', 'watching', 'triggered',
  'outreach_ready', 'contacted', 'engaged', 'meeting', 'qualified_opportunity',
  'proposal', 'closed_won', 'closed_lost', 'not_now', 'suppressed'
);

create table account_states (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  state lifecycle_state not null,
  reason text not null default '',
  entered_at timestamptz not null default now()
);

create index account_states_company_idx on account_states (company_id, entered_at desc);

-- ---------------------------------------------------------------------------
-- Account Memory — nie wieder bei null starten
-- ---------------------------------------------------------------------------

create type memory_kind as enum (
  'pain_confirmed', 'pain_partial', 'assumption_rejected', 'do_not_claim',
  'timing', 'promise', 'note'
);

create table account_memory (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  kind memory_kind not null,
  text text not null,
  created_at timestamptz not null default now()
);

create index account_memory_company_idx on account_memory (company_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Opportunity Score (vier Teil-Scores, transparent statt magisch)
-- ---------------------------------------------------------------------------

create table opportunity_scores (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  fit int not null check (fit between 0 and 100),
  pain int not null check (pain between 0 and 100),
  timing int not null check (timing between 0 and 100),
  contactability int not null check (contactability between 0 and 100),
  total int not null check (total between 0 and 100),
  scored_at timestamptz not null default now()
);

create index opportunity_scores_company_idx on opportunity_scores (company_id, scored_at desc);

-- ---------------------------------------------------------------------------
-- Revenue Outcome Tracking — Attribution bis auf die Hypothese
-- ---------------------------------------------------------------------------

create table revenue_outcomes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  result text not null check (result in ('won', 'lost')),
  revenue numeric(12, 2) not null default 0,
  play_id uuid references plays (id) on delete set null,
  original_trigger_id text,
  initial_pain_id text,
  confirmed_pain_ids text[] not null default '{}',
  first_persona text,
  winning_persona text,
  first_channel channel,
  winning_angle text,
  winning_proof text,
  sales_cycle_days int,
  -- Loss Intelligence: nicht nur "too_expensive", sondern Grund + Lernpunkt
  loss_reason text,
  loss_learning text,        -- z. B. "Opportunity Score senken bei aktiver ERP-Migration"
  closed_at timestamptz not null default now()
);

create index revenue_outcomes_company_idx on revenue_outcomes (company_id);
create index revenue_outcomes_play_idx on revenue_outcomes (play_id);
