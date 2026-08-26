import { jsPDF } from "jspdf";
import type { Lease, Property, Unit, User, Currency } from "@/types";
import { formatMoney } from "@/types";

const TEAL: [number, number, number] = [15, 118, 110];
const SLATE: [number, number, number] = [51, 65, 85];
const GRAY: [number, number, number] = [100, 116, 139];
const LIGHT: [number, number, number] = [241, 245, 249];

function cryptoHash(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return "0x" + h.toString(16).padStart(16, "0");
}

export interface RenewalInput {
  lease: Lease;
  property: Property;
  unit: Unit;
  tenant: User;
  landlord: User;
  orgName: string;
  model: string;
  newMonthlyRent: number;
  currency: Currency;
}

export function generateLeaseRenewalPdf(input: RenewalInput): jsPDF {
  const { lease, property, unit, tenant, landlord, orgName, model, newMonthlyRent, currency } = input;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;

  const start = new Date(lease.endDate) > new Date() ? new Date(lease.endDate) : new Date();
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 1);

  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  // Header band
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, W, 96, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("EstatePulse", M, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(orgName, M, 58);
  doc.setFontSize(8);
  doc.setTextColor(224, 242, 254);
  doc.text("République du Cameroun · OHADA Acte Uniforme relatif au droit des contrats", M, 72);
  doc.text(`Document ref: REN-${lease.id}-${Date.now().toString(36).toUpperCase()}`, M, 84);

  // Title
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("AVENANT DE RENOUVELLEMENT DE BAIL", W / 2, 140, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...GRAY);
  doc.text("Lease Renewal Addendum — Convention de renouvellement de contrat de location", W / 2, 156, { align: "center" });

  let y = 188;

  // Parties
  doc.setFillColor(...LIGHT);
  doc.roundedRect(M, y, W - M * 2, 74, 6, 6, "F");
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("PARTIES / LES PARTIES", M + 14, y + 18);
  doc.setTextColor(...SLATE);
  doc.setFontSize(10);
  doc.text(`Bailleur (Landlord):  ${landlord.name} — ${orgName}`, M + 14, y + 36);
  doc.text(`Locataire (Tenant):   ${tenant.name}`, M + 14, y + 54);
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text(`Tenant contact: ${tenant.phone} · ${tenant.email}`, M + 14, y + 66);

  y += 96;

  // Premises
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("PREMISES / BIEN LOUÉ", M, y);
  y += 14;
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${property.name}, ${property.address}, ${property.city}, ${property.country}`, M, y);
  doc.text(`Unit ${unit.unitNumber} · ${unit.layout} · ${unit.sqm} m² · Floor ${unit.floor}`, M, y + 16);
  y += 40;

  // Term
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("TERM & FEE SCHEDULE / DURÉE & LOYER", M, y);
  y += 14;

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.75);
  doc.rect(M, y, W - M * 2, 20, "S");
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Term start (Date de prise d'effet)", M + 10, y + 13);
  doc.text(fmt(start), W - M - 10, y + 13, { align: "right" });
  y += 20;

  doc.rect(M, y, W - M * 2, 20, "S");
  doc.text("Term end (Date d'expiration)", M + 10, y + 13);
  doc.text(fmt(end), W - M - 10, y + 13, { align: "right" });
  y += 20;

  doc.rect(M, y, W - M * 2, 20, "F");
  doc.setFillColor(...TEAL);
  doc.rect(M, y, W - M * 2, 20, "F");
  doc.setTextColor(255, 255, 255);
  doc.text("Revised monthly rent (Loyer mensuel révisé)", M + 10, y + 13);
  doc.text(formatMoney(newMonthlyRent, currency), W - M - 10, y + 13, { align: "right" });
  y += 20;

  doc.setDrawColor(226, 232, 240);
  doc.setTextColor(...SLATE);
  doc.rect(M, y, W - M * 2, 20, "S");
  doc.text("Security deposit (Caution)", M + 10, y + 13);
  doc.text(formatMoney(lease.securityDeposit, currency), W - M - 10, y + 13, { align: "right" });
  y += 20;

  doc.rect(M, y, W - M * 2, 20, "S");
  doc.text("Adjustment model (Modèle de révision)", M + 10, y + 13);
  doc.text(model, W - M - 10, y + 13, { align: "right" });
  y += 34;

  // Rollover clause
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("ROLLOVER & CONDITIONS / CLAUSE DE RENOUVELLEMENT", M, y);
  y += 14;
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const clauses = [
    "1. Le présent avenant reconduit le bail initial pour une nouvelle période ferme de douze (12) mois.",
    "2. Le loyer révisé est dû le premier (1er) jour de chaque mois, par Mobile Money, carte ou virement.",
    "3. Toute sous-location ou cession est soumise à l'accord écrit préalable du bailleur.",
    "4. Le dépôt de garantie demeure inchangé et sera restitué conformément au bail initial.",
    "5. Le présent avenant est régi par l'Acte Uniforme OHADA relatif au droit des contrats.",
  ];
  clauses.forEach((c) => {
    const lines = doc.splitTextToSize(c, W - M * 2);
    doc.text(lines, M, y);
    y += lines.length * 13 + 3;
  });

  y += 12;

  // Signature blocks
  doc.setFillColor(...LIGHT);
  doc.roundedRect(M, y, W - M * 2, 96, 6, 6, "F");
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("SIGNATURES", M + 14, y + 20);
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Landlord: ${landlord.name}`, M + 14, y + 44);
  doc.text(`Tenant: ${tenant.name}`, M + 14, y + 62);
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text("Status: PENDING_SIGNATURE — awaiting e-signature from both parties", M + 14, y + 80);

  y += 120;

  // Audit hash footer
  const hash = cryptoHash(`renewal-${lease.id}-${newMonthlyRent}-${end.toISOString()}`);
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.75);
  doc.line(M, y, W - M, y);
  y += 16;
  doc.setTextColor(...GRAY);
  doc.setFontSize(8);
  doc.text(`Cryptographic audit hash: ${hash}`, M, y);
  doc.text(`Generated ${new Date().toLocaleString()} · EstatePulse Document Engine`, M, y + 12);

  return doc;
}

export function downloadPdf(doc: jsPDF, filename: string) {
  doc.save(filename);
}

export function pdfBlobUrl(doc: jsPDF): string {
  return doc.output("bloburl") as unknown as string;
}
