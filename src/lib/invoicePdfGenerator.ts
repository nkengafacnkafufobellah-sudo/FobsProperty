import { jsPDF } from "jspdf";
import type { Lease, User, Unit, Property, Currency } from "@/types";
import { formatMoney } from "@/types";

const TEAL: [number, number, number] = [15, 118, 110];
const SLATE: [number, number, number] = [51, 65, 85];
const GRAY: [number, number, number] = [100, 116, 139];

export interface InvoiceInput {
  invoiceNumber: string;
  lease: Lease;
  tenant: User;
  unit: Unit;
  property: Property;
  orgName: string;
  period: string;
  dueDate: string;
  lineItems: Array<{ description: string; amount: number }>;
  currency: Currency;
}

export function generateInvoicePdf(input: InvoiceInput): jsPDF {
  const { invoiceNumber, tenant, unit, property, orgName, period, dueDate, lineItems, currency } = input;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;

  const total = lineItems.reduce((s, i) => s + i.amount, 0);

  // Header
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, W, 96, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("EstatePulse", M, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(orgName, M, 58);
  doc.setFontSize(16);
  doc.text("RENT INVOICE / FACTURE DE LOYER", W - M, 44, { align: "right" });
  doc.setFontSize(10);
  doc.text(`#${invoiceNumber}`, W - M, 62, { align: "right" });

  let y = 128;

  // Billing details
  doc.setTextColor(...GRAY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILLED TO", M, y);
  y += 14;
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(tenant.name, M, y);
  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text(`${tenant.email} · ${tenant.phone}`, M, y + 14);
  doc.text(`${property.name}, ${property.address}`, M, y + 28);
  doc.text(`${property.city}, ${property.country} · Unit ${unit.unitNumber}`, M, y + 42);

  y += 66;

  // Invoice meta
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.75);
  const metaRows: Array<[string, string]> = [
    ["Invoice number", `#${invoiceNumber}`],
    ["Rent period", period],
    ["Due date", dueDate],
    ["Status", "Due"],
  ];
  metaRows.forEach(([label, value], i) => {
    const x = M + (i % 2) * ((W - M * 2) / 2);
    const yy = y + Math.floor(i / 2) * 26;
    if (yy + 26 <= doc.internal.pageSize.getHeight() - 60) {
      doc.rect(x, yy, (W - M * 2) / 2, 26, "S");
      doc.setTextColor(...GRAY);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(label.toUpperCase(), x + 10, yy + 11);
      doc.setTextColor(...SLATE);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(value, x + 10, yy + 20);
    }
  });

  y += 56;

  // Line items table
  doc.setFillColor(...TEAL);
  doc.roundedRect(M, y, W - M * 2, 24, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("DESCRIPTION", M + 12, y + 16);
  doc.text("AMOUNT", W - M - 12, y + 16, { align: "right" });
  y += 24;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  lineItems.forEach((item, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(M, y, W - M * 2, 24, "F");
    }
    doc.setTextColor(...SLATE);
    doc.text(item.description, M + 12, y + 16);
    doc.setFont("helvetica", "bold");
    doc.text(formatMoney(item.amount, currency), W - M - 12, y + 16, { align: "right" });
    doc.setFont("helvetica", "normal");
    y += 24;
  });

  // Total
  y += 6;
  doc.setFillColor(...TEAL);
  doc.roundedRect(M, y, W - M * 2, 32, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL DUE", M + 12, y + 21);
  doc.text(formatMoney(total, currency), W - M - 12, y + 21, { align: "right" });

  y += 56;
  doc.setDrawColor(...TEAL);
  doc.line(M, y, W - M, y);
  y += 16;
  doc.setTextColor(...GRAY);
  doc.setFontSize(8);
  doc.text(`EstatePulse · ${orgName} · Generated ${new Date().toLocaleString()}`, M, y);
  doc.text(`Invoice ${invoiceNumber}`, W - M, y, { align: "right" });

  return doc;
}

export function downloadPdf(doc: jsPDF, filename: string) {
  doc.save(filename);
}
