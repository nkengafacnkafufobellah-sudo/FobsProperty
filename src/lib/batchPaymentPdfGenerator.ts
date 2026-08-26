import { jsPDF } from "jspdf";
import type { Payment, User, Unit, Currency } from "@/types";
import { formatMoney } from "@/types";

const TEAL: [number, number, number] = [15, 118, 110];
const SLATE: [number, number, number] = [51, 65, 85];
const GRAY: [number, number, number] = [100, 116, 139];
const LIGHT: [number, number, number] = [248, 250, 252];

export interface BatchStatementInput {
  orgName: string;
  currency: Currency;
  period: string;
  payments: Array<{
    payment: Payment;
    tenant: User;
    unit: Unit;
    propertyName: string;
  }>;
  grossRentPotential: number;
  outstanding: number;
}

const METHOD_LABEL: Record<string, string> = {
  MTN_MONEY: "MTN Mobile Money",
  ORANGE_MONEY: "Orange Money",
  CAMERPAY: "CamerPay",
  CARD: "Card (Stripe)",
  BANK: "Bank transfer",
};

export function generateBatchStatementPdf(input: BatchStatementInput): jsPDF {
  const { orgName, currency, period, payments, grossRentPotential, outstanding } = input;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;

  const total = payments.reduce((s, p) => s + p.payment.amount, 0);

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
  doc.text("PAYMENT STATEMENT / ÉTAT DES PAIEMENTS", W - M, 44, { align: "right" });
  doc.setFontSize(10);
  doc.text(`Period: ${period}`, W - M, 62, { align: "right" });

  let y = 126;

  // Summary cards
  const cardW = (W - M * 2 - 24) / 3;
  const cards: Array<[string, string]> = [
    ["Collected", formatMoney(total, currency)],
    ["Gross potential", formatMoney(grossRentPotential, currency)],
    ["Outstanding", formatMoney(outstanding, currency)],
  ];
  cards.forEach(([label, value], i) => {
    const x = M + i * (cardW + 12);
    doc.setFillColor(...LIGHT);
    doc.roundedRect(x, y, cardW, 52, 6, 6, "F");
    doc.setTextColor(...GRAY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(label.toUpperCase(), x + 12, y + 20);
    doc.setTextColor(...SLATE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(value, x + 12, y + 38);
  });

  y += 78;

  // Table header
  doc.setFillColor(...TEAL);
  doc.roundedRect(M, y, W - M * 2, 24, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const cols = [80, 150, 80, 110, 90];
  let cx = M + 12;
  ["REF", "TENANT", "UNIT", "METHOD", "AMOUNT"].forEach((h, i) => {
    doc.text(h, cx, y + 16);
    cx += cols[i];
  });
  y += 24;

  // Rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const rowH = 22;
  let page = 1;
  payments.forEach(({ payment, tenant, unit }, idx) => {
    if (y + rowH > doc.internal.pageSize.getHeight() - 80) {
      doc.addPage();
      page++;
      y = 60;
      doc.setTextColor(...SLATE);
      doc.setFontSize(8);
      doc.text(`EstatePulse — ${orgName} — Statement (continued)`, M, y - 20);
      y = 70;
    }
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(M, y - 4, W - M * 2, rowH, "F");
    }
    cx = M + 12;
    doc.setTextColor(...SLATE);
    doc.setFont("helvetica", "bold");
    doc.text(payment.reference, cx, y + 8);
    cx += cols[0];
    doc.setFont("helvetica", "normal");
    doc.text(tenant.name, cx, y + 8);
    cx += cols[1];
    doc.text(unit.unitNumber, cx, y + 8);
    cx += cols[2];
    doc.text(METHOD_LABEL[payment.method] ?? payment.method, cx, y + 8);
    cx += cols[3];
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...TEAL);
    doc.text(formatMoney(payment.amount, currency), cx, y + 8);
    y += rowH;
  });

  // Total row
  y += 6;
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.75);
  doc.line(M, y, W - M, y);
  y += 22;
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL COLLECTED", M, y);
  doc.setTextColor(...TEAL);
  doc.text(formatMoney(total, currency), W - M, y, { align: "right" });

  y += 30;
  doc.setDrawColor(...TEAL);
  doc.line(M, y, W - M, y);
  y += 16;
  doc.setTextColor(...GRAY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(`Generated ${new Date().toLocaleString()} · EstatePulse Financial Engine · ${payments.length} transactions`, M, y);
  doc.text(`Page ${page}`, W - M, y, { align: "right" });

  return doc;
}

export function downloadPdf(doc: jsPDF, filename: string) {
  doc.save(filename);
}
