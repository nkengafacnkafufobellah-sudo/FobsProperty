"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, Download, FileText, Search } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button } from "@/components/ui";
import { buildRentRoll, exportRentRollCsv, exportRentRollPdf, type RentRollRow } from "@/lib/rentRoll";
import { formatMoney } from "@/types";

const STATUS_COLOR: Record<string, { label: string; color: string }> = {
  occupied: { label: "Occupied", color: "emerald" },
  vacant: { label: "Vacant", color: "slate" },
  reserved: { label: "Reserved", color: "amber" },
  maintenance: { label: "Maintenance", color: "rose" },
};

export function RentRoll() {
  const { data, currentOrg } = useApp();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | string>("all");

  const rows = useMemo(
    () => (data && currentOrg ? buildRentRoll(data, currentOrg.id) : []),
    [data, currentOrg],
  );

  if (!data || !currentOrg) return null;
  const cur = currentOrg.currency;

  const filtered = rows.filter((r) => {
    const matchQ =
      !query.trim() ||
      r.tenantName.toLowerCase().includes(query.toLowerCase()) ||
      r.unitNumber.toLowerCase().includes(query.toLowerCase()) ||
      r.propertyName.toLowerCase().includes(query.toLowerCase());
    const matchS = statusFilter === "all" || r.status === statusFilter;
    return matchQ && matchS;
  });

  const totalRent = filtered.reduce((s, r) => s + r.monthlyRent, 0);
  const totalBalance = filtered.reduce((s, r) => s + r.balance, 0);
  const occupied = filtered.filter((r) => r.status === "occupied").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rent Roll</h1>
          <p className="text-sm text-slate-500">
            Complete tenancy schedule — units, tenants, rent & outstanding balances.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => exportRentRollCsv(rows, currentOrg.name, cur)}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" onClick={() => exportRentRollPdf(rows, currentOrg.name, cur)}>
            <FileText className="h-4 w-4" /> PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total units", value: String(filtered.length), accent: "text-slate-900" },
          { label: "Occupied", value: String(occupied), accent: "text-emerald-600" },
          { label: "Gross rent", value: formatMoney(totalRent, cur), accent: "text-slate-900" },
          { label: "Outstanding", value: formatMoney(totalBalance, cur), accent: totalBalance > 0 ? "text-rose-600" : "text-emerald-600" },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className={`mt-1 text-lg font-semibold ${s.accent}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tenant, unit, property…"
              className="w-64 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:bg-white"
            />
          </div>
          <div className="flex gap-1">
            {["all", "occupied", "vacant", "reserved", "maintenance"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${statusFilter === s ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Unit</th>
              <th className="px-5 py-3">Property</th>
              <th className="px-5 py-3">Tenant</th>
              <th className="px-5 py-3">Layout</th>
              <th className="px-5 py-3 text-right">Rent</th>
              <th className="px-5 py-3 text-right">Last payment</th>
              <th className="px-5 py-3 text-right">Balance</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r: RentRollRow, i) => {
              const s = STATUS_COLOR[r.status];
              return (
                <tr key={i} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-medium text-slate-900">{r.unitNumber}</td>
                  <td className="px-5 py-3 text-slate-600">{r.propertyName}</td>
                  <td className="px-5 py-3 text-slate-600">{r.tenantName}</td>
                  <td className="px-5 py-3 text-slate-600">{r.layout} · {r.sqm}m²</td>
                  <td className="px-5 py-3 text-right font-medium text-slate-900">{formatMoney(r.monthlyRent, cur)}</td>
                  <td className="px-5 py-3 text-right text-slate-600">
                    {r.lastPayment ? `${formatMoney(r.lastPayment, cur)}` : "—"}
                    {r.lastPaymentDate && <span className="block text-[10px] text-slate-400">{r.lastPaymentDate}</span>}
                  </td>
                  <td className={`px-5 py-3 text-right font-medium ${r.balance > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                    {r.balance > 0 ? formatMoney(r.balance, cur) : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <Badge color={s.color} dot>{s.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
            <FileSpreadsheet className="h-4 w-4" /> No units match your filter.
          </p>
        )}
      </Card>
    </div>
  );
}
