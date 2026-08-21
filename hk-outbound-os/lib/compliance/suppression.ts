import type { Contact, SuppressionEntry } from "../types";

/**
 * Global Suppression Engine.
 *
 * Ein Opt-out gilt kanalübergreifend (LinkedIn, Instagram, E-Mail, Telefon)
 * und dauerhaft. Drei Ebenen:
 *
 *   contact — ein einzelner Kontakt
 *   company — ein Unternehmen (alle Kontakte)
 *   domain  — eine E-Mail-/Web-Domain (alle Kontakte, alle Unternehmen)
 *
 * Jede Stelle im System, die Outreach vorbereitet oder freigibt, MUSS vorher
 * `checkSuppression` aufrufen. Es gibt bewusst keinen Override-Mechanismus.
 */

export interface SuppressionCheck {
  suppressed: boolean;
  matchedBy: SuppressionEntry | null;
}

export function normalizeDomain(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/^@/, "")
    .split("/")[0];
}

export function domainOfEmail(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 0) return null;
  return normalizeDomain(email.slice(at + 1));
}

export function checkSuppression(
  entries: SuppressionEntry[],
  target: {
    contactId?: string;
    companyId?: string;
    /** Firmen-Domain und/oder E-Mail-Domain des Kontakts */
    domains?: string[];
  },
): SuppressionCheck {
  const domains = (target.domains ?? []).map(normalizeDomain);

  for (const entry of entries) {
    if (entry.scope === "contact" && target.contactId && entry.value === target.contactId) {
      return { suppressed: true, matchedBy: entry };
    }
    if (entry.scope === "company" && target.companyId && entry.value === target.companyId) {
      return { suppressed: true, matchedBy: entry };
    }
    if (entry.scope === "domain" && domains.includes(normalizeDomain(entry.value))) {
      return { suppressed: true, matchedBy: entry };
    }
  }
  return { suppressed: false, matchedBy: null };
}

export function suppressionTargetsForContact(
  contact: Contact,
  companyDomain: string,
): { contactId: string; companyId: string; domains: string[] } {
  const domains = [companyDomain];
  if (contact.email) {
    const d = domainOfEmail(contact.email);
    if (d) domains.push(d);
  }
  return { contactId: contact.id, companyId: contact.companyId, domains };
}
