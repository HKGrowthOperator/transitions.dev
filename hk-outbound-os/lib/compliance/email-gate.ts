import type { Contact, SuppressionEntry } from "../types";
import { checkSuppression, suppressionTargetsForContact } from "./suppression";

/**
 * E-Mail-Gate (§ 7 UWG).
 *
 * Werbung per elektronischer Post erfordert grundsätzlich vorherige
 * ausdrückliche Einwilligung (§ 7 Abs. 2 Nr. 2 UWG); § 7 Abs. 3 UWG enthält
 * eine eng begrenzte Bestandskundenausnahme. Dieses Gate erzwingt das
 * technisch:
 *
 *   EMAIL_SEND_ENABLED == true  nur wenn
 *     1. der Kontakt nicht auf der Suppression-Liste steht (contact/company/domain),
 *     2. emailStatus einer der freigegebenen Status ist,
 *     3. eine Rechtsgrundlage mit Quelle, Datum und Nachweis hinterlegt ist.
 *
 * In V1 versendet das System ohnehin nichts automatisch — aber das Gate ist
 * von Anfang an die einzige Stelle, die über E-Mail-Freigabe entscheidet,
 * damit V2 (Sequenzen) es nicht umgehen kann.
 */

const ALLOWED_STATUSES = new Set(["permission_obtained", "existing_customer_exception", "inbound"]);

export interface EmailGateResult {
  enabled: boolean;
  reasons: string[];
}

export function emailSendEnabled(
  contact: Contact,
  companyDomain: string,
  suppression: SuppressionEntry[],
): EmailGateResult {
  const reasons: string[] = [];

  const sup = checkSuppression(suppression, suppressionTargetsForContact(contact, companyDomain));
  if (sup.suppressed) {
    reasons.push(
      `Suppression aktiv (${sup.matchedBy?.scope}: ${sup.matchedBy?.value} — ${sup.matchedBy?.reason})`,
    );
  }

  if (!ALLOWED_STATUSES.has(contact.emailStatus)) {
    reasons.push(`email_status "${contact.emailStatus}" erlaubt keinen Versand (§ 7 UWG)`);
  }

  if (!contact.emailLegalBasis) {
    reasons.push("Keine Rechtsgrundlage hinterlegt (legal_basis / source / date / proof fehlen)");
  } else {
    const { legalBasis, source, date, proof } = contact.emailLegalBasis;
    if (!legalBasis || !source || !date || !proof) {
      reasons.push("Rechtsgrundlage unvollständig — alle vier Felder sind Pflicht");
    }
  }

  if (!contact.email) {
    reasons.push("Keine E-Mail-Adresse hinterlegt");
  }

  return { enabled: reasons.length === 0, reasons };
}
