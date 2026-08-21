import type { Company, Contact, OutreachDraft, SalesTask } from "../types";

/**
 * CRM-Adapter-Schnittstelle (V3).
 *
 * Das System hängt nirgendwo direkt an HubSpot: alle CRM-Operationen laufen
 * über dieses Interface. In V3 kommt der echte HubSpotAdapter (Companies,
 * Contacts, Deals, Tasks, Activity-Sync); bis dahin loggt der NoopAdapter.
 * Gleiches Muster gilt für E-Mail-Provider (lib/email/, V2) — kein Modul
 * spricht je direkt mit Gmail/Microsoft/SMTP.
 */

export interface CrmAdapter {
  readonly name: string;
  upsertCompany(company: Company): Promise<{ externalId: string } | null>;
  upsertContact(contact: Contact): Promise<{ externalId: string } | null>;
  logActivity(companyId: string, summary: string): Promise<void>;
  createTask(task: SalesTask): Promise<void>;
  logSentMessage(draft: OutreachDraft): Promise<void>;
}

export class NoopCrmAdapter implements CrmAdapter {
  readonly name = "noop";
  async upsertCompany(): Promise<null> {
    return null;
  }
  async upsertContact(): Promise<null> {
    return null;
  }
  async logActivity(): Promise<void> {}
  async createTask(): Promise<void> {}
  async logSentMessage(): Promise<void> {}
}

export function getCrmAdapter(): CrmAdapter {
  // TODO(V3): if (process.env.HUBSPOT_ACCESS_TOKEN) return new HubSpotAdapter(...)
  return new NoopCrmAdapter();
}
