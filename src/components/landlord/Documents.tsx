"use client";

import { useMemo, useState } from "react";
import { FileText, FileSignature, Search, Download } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge } from "@/components/ui";
import { generateDocumentPdf, downloadPdf } from "@/lib/documentPdfGenerator";
import type { DocumentCategory, SignatureStatus } from "@/types";

const CATEGORY_COLORS: Record<DocumentCategory, string> = {
  LEASE: "indigo",
  RENEWAL: "teal",
  INSPECTION: "amber",
  VENDOR_CONTRACT: "sky",
  PAYMENT_RECEIPT: "emerald",
  OTHER: "slate",
};

function sigBadge(s: SignatureStatus) {
  if (s === "COUNTERSIGNED") return <Badge color="teal" dot>Countersigned</Badge>;
  if (s === "SIGNED") return <Badge color="emerald" dot>Signed</Badge>;
  return <Badge color="amber" dot>Pending signature</Badge>;
}

export function Documents() {
  const { data, currentOrg } = useApp();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"all" | DocumentCategory>("all");

  const docs = useMemo(
    () =>
      data && currentOrg
        ? data.documents.filter((d) => d.orgId === currentOrg.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [data, currentOrg],
  );

  if (!data || !currentOrg) return null;

  const handleDownload = (d: (typeof docs)[number]) => {
    const landlord = data.users.find((u) => u.orgId === currentOrg.id && u.role === "landlord");
    const pdf = generateDocumentPdf({
      doc: d,
      orgName: currentOrg.name,
      partyA: landlord?.name ?? currentOrg.name,
      partyB: "Counterparty (see vault record)",
    });
    downloadPdf(pdf, `${d.name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
  };

  const filtered = docs.filter((d) => {
    const matchQ = d.name.toLowerCase().includes(query.toLowerCase());
    const matchC = cat === "all" || d.category === cat;
    return matchQ && matchC;
  });

  const categories = Array.from(new Set(docs.map((d) => d.category)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Document Hub</h1>
        <p className="text-sm text-slate-500">Centralized vault for leases, renewals, inspections & contracts.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents…"
            className="w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          <button onClick={() => setCat("all")} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${cat === "all" ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}>
            All
          </button>
          {categories.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${cat === c ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}>
              {c.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((d) => (
          <Card key={d.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  {d.signedStatus === "PENDING_SIGNATURE" ? <FileSignature className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{d.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge color={CATEGORY_COLORS[d.category]}>{d.category.replace("_", " ")}</Badge>
                    {sigBadge(d.signedStatus)}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="font-mono text-[11px] text-slate-400">{d.hash}</span>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-slate-400">{new Date(d.createdAt).toLocaleDateString()}</span>
                <button
                  onClick={() => handleDownload(d)}
                  className="flex items-center gap-1 text-xs font-medium text-teal-600 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
