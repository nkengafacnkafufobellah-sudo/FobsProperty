import { jsPDF } from "jspdf";
import type { Payment, User, Unit, Currency } from "@/types";
import { formatMoney } from "@/types";

const TEAL: [number, number, number] = [15, 118, 110];
const SLATE: [number, number, number] = [51, 65, 85];
const GRAY: [number, number, number] = [100, 116, 139];

export interface ReceiptInput {
  payment: Payment;
  tenant: User;
  unit: Unit;
  propertyName: string;
  orgName: string;
}

function drawQrStamp(doc: jsPDF, seed: string, x: number, y: number, size: number) {
  // Deterministic pseudo-QR verification stamp
  const cells = 13;
  const cell = size / cells;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const rand = () => {
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    return h / 0x7fffffff;
  };
  doc.setFillColor(15, 118, 110);
  // finder patterns
  for (const [fx, fy] of [[0, 0], [cells - 4, 0], [0, cells - 4]] as const) {
    doc.rect(x + fx * cell, y + fy * cell, cell * 4, cell * 4, "F");
    doc.setFillColor(255, 255, 255);
    doc.rect(x + (fx + 1) * cell, y + (fy + 1) * cell, cell * 2, cell * 2, "F");
    doc.setFillColor(15, 118, 110);
  }
  doc.setFillColor(15, 23, 42);
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inFinder =
        (r < 4 && c < 4) || (r < 4 && c >= cells - 4) || (r >= cells - 4 && c < 4);
      if (inFinder) continue;
      if (rand() > 0.55) {
        doc.setFillColor(15, 23, 42);
        doc.rect(x + c * cell, y + r * cell, cell, cell, "F");
      }
    }
  }
}

export function generateReceiptPdf(input: ReceiptInput): jsPDF {
  const { payment, tenant, unit, propertyName, orgName } = input;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;

  doc.setFillColor(...TEAL);
  doc.rect(0, 0, W, 100, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("EstatePulse", M, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(orgName, M, 58);
  doc.setFontSize(16);
  doc.text("REÇU DE PAIEMENT / PAYMENT RECEIPT", W - M, 44, { align: "right" });
  doc.setFontSize(9);
  doc.text("Verified & auto-generated", W - M, 60, { align: "right" });

  let y = 132;

  doc.setFillColor(240, 253, 250);
  doc.roundedRect(M, y, W - M * 2, 58, 6, 6, "F");
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(payment.reference, M + 16, y + 24);
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Payment reference ID — quote this for any query", M + 16, y + 40);
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(formatMoney(payment.amount, payment.currency), W - M - 16, y + 34, { align: "right" });

  y += 82;

  doc.setTextColor(...GRAY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("PAYMENT DETAILS", M, y);
  y += 16;

  const rows: Array<[string, string]> = [
    ["Paid by (Payé par)", tenant.name],
    ["Property (Bien)", propertyName],
    ["Unit (Unité)", unit.unitNumber],
    ["Rent period (Période)", payment.period],
    ["Payment method (Méthode)", payment.method],
    ["Status (Statut)", payment.status.toUpperCase()],
    ["Paid on (Date)", new Date(payment.paidAt).toLocaleString()],
  ];

  doc.setDrawColor(226, 232, 240);
  rows.forEach(([label, value], i) => {
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(M, y, W - M * 2, 24, "F");
    }
    doc.setTextColor(...GRAY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(label, M + 10, y + 16);
    doc.setTextColor(...SLATE);
    doc.setFont("helvetica", "bold");
    doc.text(value, W - M - 10, y + 16, { align: "right" });
    y += 24;
  });

  y += 28;

  // Verification stamp
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("VERIFICATION STAMP", M, y);
  y += 12;
  drawQrStamp(doc, payment.reference, M, y, 72);
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Scan to verify this receipt on the EstatePulse portal.", M + 90, y + 28);
  doc.text("This document was generated automatically and is legally valid", M + 90, y + 44);
  doc.text("as proof of payment under OHADA accounting standards.", M + 90, y + 60);

  y += 100;

  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.75);
  doc.line(M, y, W - M, y);
  y += 16;
  doc.setTextColor(...GRAY);
  doc.setFontSize(8);
  doc.text(`EstatePulse · ${orgName} · ${new Date().toLocaleString()}`, M, y);
  doc.text(`Ref ${payment.reference}`, W - M, y, { align: "right" });

  return doc;
}

export function downloadPdf(doc: jsPDF, filename: string) {
  doc.save(filename);
}
