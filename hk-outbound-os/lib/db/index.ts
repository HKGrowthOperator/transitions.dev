import { MemoryStore } from "./memory-store";
import type { Store } from "./store";

/**
 * Store-Auswahl.
 *
 * V1 läuft auf dem MemoryStore (Seed-Daten, sofort lauffähig). Sobald
 * SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY gesetzt sind, wird hier ein
 * SupabaseStore eingehängt (Schema liegt fertig in database/schema.sql).
 * Der Rest der App merkt davon nichts — alle Zugriffe laufen über das
 * Store-Interface.
 */

const globalStore = globalThis as unknown as { __hkOutboundStore?: Store };

export function getStore(): Store {
  if (!globalStore.__hkOutboundStore) {
    // TODO(V1.1): if (process.env.SUPABASE_URL) return new SupabaseStore(...)
    globalStore.__hkOutboundStore = new MemoryStore();
  }
  return globalStore.__hkOutboundStore;
}
