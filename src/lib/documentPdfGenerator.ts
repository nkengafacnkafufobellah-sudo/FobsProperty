import { jsPDF } from "jspdf";
import type { EstateDocument } from "@/types";

const TEAL: [number, number, number] = [15, 118, 110];
const SLATE: [number, number, number] = [51, 65, 85];
const GRAY: [number, number, number] = [100, 116, 139];

const CATEGORY_LABEL: Record<string, string> = {
  LEASE: "Lease Agreement",
  RENEWAL: "Renewal Extension",
  INSPECTION: "Inspection Report",
  VENDOR_CONTRACT: "Vendor Contract",
  PAYMENT_RECEIPT: "Payment Receipt",
  OTHER: "Document",
};

export interface DocumentPdfInput {
  doc: EstateDocument;
  orgName: string;
  partyA: string;
  partyB: string;
}

export function generateDocumentPdf(input: DocumentPdfInput): jsPDF {
  const { doc: estateDoc, orgName, partyA, partyB } = input;
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  const M = 48;

  pdf.setFillColor(...TEAL);
  pdf.rect(0, 0, W, 96, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.text("EstatePulse", M, 42);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(orgName, M, 58);
  pdf.setTextColor(224, 242, 254);
  pdf.setFontSize(8);
  pdf.text(`Document ref: DOC-${estateDoc.id} · ${estateDoc.hash}`, M, 72);

  pdf.setTextColor(...SLATE);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text(CATEGORY_LABEL[estateDoc.category] ?? "Document", M, 130);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(...GRAY);
  pdf.text(estateDoc.name, M, 150);

  let y = 190;

  // Metadata table
  const rows: Array<[string, string]> = [
    ["Category", CATEGORY_LABEL[estateDoc.category] ?? estateDoc.category],
    ["Party A (Landlord)", partyA],
    ["Party B (Counterparty)", partyB],
    ["Signature status", estateDoc.signedStatus.replace(/_/g, " ")],
    ["Created", new Date(estateDoc.createdAt).toLocaleString()],
    ["Audit hash", estateDoc.hash],
  ];

  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.75);
  rows.forEach(([label, value], i) => {
    if (i % 2 === 0) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(M, y, W - M * 2, 26, "F");
    }
    pdf.setTextColor(...GRAY);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text(label, M + 12, y + 17);
    pdf.setTextColor(...SLATE);
    pdf.setFont("helvetica", "bold");
    pdf.text(value, W - M - 12, y + 17, { align: "right" });
    y += 26;
  });

  y += 30;

  // Placeholder body
  pdf.setTextColor(...TEAL);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text("DOCUMENT BODY", M, y);
  y += 16;
  pdf.setTextColor(...SLATE);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  const body = [
    "This document was generated and managed by the EstatePulse Document Engine.",
    "Its integrity is verified by the cryptographic audit hash printed above and below.",
    "This record is retained in the organization's centralized document vault and is",
    "governed by the applicable legal framework (including OHADA for member states).",
    "",
    "Signature block reserved for authorized parties.",
  ];
  body.forEach((line) => {
    if (line === "") {
      y += 12;
      return;
    }
    const lines = pdf.splitTextToSize(line, W - M * 2);
    pdf.text(lines, M, y);
    y += lines.length * 13 + 2;
  });

  y += 20;
  pdf.setDrawColor(...TEAL);
  pdf.line(M, y, W - M, y);
  y += 16;
  pdf.setTextColor(...GRAY);
  pdf.setFontSize(8);
  pdf.text(`EstatePulse Document Engine · ${orgName} · Hash ${estateDoc.hash}`, M, y);

  return pdf;
}

export function downloadPdf(pdf: jsPDF, filename: string) {
  pdf.save(filename);
}
