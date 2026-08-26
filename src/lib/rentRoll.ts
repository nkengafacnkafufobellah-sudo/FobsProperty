import { jsPDF } from "jspdf";
import type { BootstrapData, Organization, Currency } from "@/types";
import { formatMoney } from "@/types";

export interface RentRollRow {
  propertyName: string;
  unitNumber: string;
  layout: string;
  sqm: number;
  tenantName: string;
  monthlyRent: number;
  status: "occupied" | "vacant" | "reserved" | "maintenance";
  lastPayment: number | null;
  lastPaymentDate: string | null;
  balance: number;
}

export function buildRentRoll(data: BootstrapData, orgId: number): RentRollRow[] {
  return data.units
    .filter((u) => u.orgId === orgId)
    .map((u) => {
      const prop = data.properties.find((p) => p.id === u.propertyId);
      const tenant = u.tenantId ? data.users.find((x) => x.id === u.tenantId) : null;
      const unitPayments = data.payments
        .filter((p) => p.unitId === u.id && p.status === "completed")
        .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
      const last = unitPayments[0];
      const now = new Date();
      const thisMonthPaid = data.payments.some(
        (p) =>
          p.unitId === u.id &&
          p.status === "completed" &&
          new Date(p.paidAt).getFullYear() === now.getFullYear() &&
          new Date(p.paidAt).getMonth() === now.getMonth(),
      );
      return {
        propertyName: prop?.name ?? "—",
        unitNumber: u.unitNumber,
        layout: u.layout,
        sqm: u.sqm,
        tenantName: tenant?.name ?? "—",
        monthlyRent: u.monthlyRent,
        status: u.status,
        lastPayment: last ? last.amount : null,
        lastPaymentDate: last ? new Date(last.paidAt).toLocaleDateString("en-GB") : null,
        balance: u.status === "occupied" && !thisMonthPaid ? u.monthlyRent : 0,
      };
    });
}

export function exportRentRollCsv(rows: RentRollRow[], orgName: string, currency: Currency) {
  const header = [
    "Property",
    "Unit",
    "Layout",
    "Sqm",
    "Tenant",
    "Status",
    "Monthly Rent",
    "Last Payment",
    "Last Payment Date",
    "Balance",
  ];
  const lines = [header.join(",")];
  rows.forEach((r) => {
    lines.push(
      [
        r.propertyName,
        r.unitNumber,
        r.layout,
        r.sqm,
        r.tenantName,
        r.status,
        r.monthlyRent,
        r.lastPayment ?? "",
        r.lastPaymentDate ?? "",
        r.balance,
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(","),
    );
  });
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rent-roll-${orgName.toLowerCase().replace(/\s+/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportRentRollPdf(rows: RentRollRow[], orgName: string, currency: Currency) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 40;

  const totalRent = rows.reduce((s, r) => s + r.monthlyRent, 0);
  const totalBalance = rows.reduce((s, r) => s + r.balance, 0);
  const occupied = rows.filter((r) => r.status === "occupied").length;

  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, W, 90, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("EstatePulse", M, 40);
  doc.setFontSize(12);
  doc.text(orgName, M, 60);
  doc.setFontSize(16);
  doc.text("RENT ROLL", W - M, 42, { align: "right" });
  doc.setFontSize(10);
  doc.text(new Date().toLocaleDateString("en-GB"), W - M, 60, { align: "right" });

  // Summary
  let y = 120;
  const cardW = (W - M * 2 - 24) / 3;
  const cards: Array<[string, string]> = [
    ["TOTAL UNITS", String(rows.length)],
    ["OCCUPIED", String(occupied)],
    ["GROSS RENT", formatMoney(totalRent, currency)],
  ];
  cards.forEach(([label, value], i) => {
    const x = M + i * (cardW + 12);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, y, cardW, 48, 6, 6, "F");
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(label, x + 12, y + 20);
    doc.setTextColor(51, 65, 85);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(value, x + 12, y + 38);
  });

  y += 72;

  // Table
  const cols = [110, 60, 110, 60, 90, 70];
  const headers = ["UNIT", "LAYOUT", "TENANT", "RENT", "LAST PMT", "BALANCE"];
  doc.setFillColor(15, 118, 110);
  doc.roundedRect(M, y, W - M * 2, 22, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  let cx = M + 10;
  headers.forEach((h, i) => {
    doc.text(h, cx, y + 15);
    cx += cols[i];
  });
  y += 22;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  rows.forEach((r, idx) => {
    if (y > doc.internal.pageSize.getHeight() - 70) {
      doc.addPage();
      y = 60;
    }
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(M, y - 2, W - M * 2, 20, "F");
    }
    cx = M + 10;
    const vals = [
      r.unitNumber,
      r.layout,
      r.tenantName,
      formatMoney(r.monthlyRent, currency),
      r.lastPayment ? formatMoney(r.lastPayment, currency) : "—",
      r.balance > 0 ? formatMoney(r.balance, currency) : "—",
    ];
    doc.setTextColor(51, 65, 85);
    vals.forEach((v, i) => {
      if (i === 3) doc.setFont("helvetica", "normal");
      if (i === 5 && r.balance > 0) doc.setTextColor(220, 38, 38);
      doc.text(v, cx, y + 10);
      doc.setTextColor(51, 65, 85);
      cx += cols[i];
    });
    y += 20;
  });

  y += 10;
  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.75);
  doc.line(M, y, W - M, y);
  y += 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text("TOTAL OUTSTANDING", M, y);
  doc.setTextColor(220, 38, 38);
  doc.text(formatMoney(totalBalance, currency), W - M, y, { align: "right" });

  doc.save(`rent-roll-${orgName.toLowerCase().replace(/\s+/g, "-")}.pdf`);
}
