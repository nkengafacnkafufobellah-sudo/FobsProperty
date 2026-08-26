"use client";

import { useMemo } from "react";
import { BarChart3, PieChart, Download, FileText, TrendingDown, TrendingUp, ScrollText } from "lucide-react";
import { jsPDF } from "jspdf";
import { generateBatchStatementPdf, downloadPdf as downloadBatchPdf } from "@/lib/batchPaymentPdfGenerator";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { StatCard, Card, Button } from "@/components/ui";
import { computeFinance } from "@/lib/selectors";
import { formatMoney, formatCompact } from "@/types";

const COLORS = ["#0f766e", "#6366f1", "#f59e0b", "#10b981", "#64748b", "#ef4444"];

export function Finances() {
  const { data, currentOrg } = useApp();

  const { metrics, expenseByCategory } = useMemo(() => {
    if (!data || !currentOrg) return { metrics: null, expenseByCategory: [] as Array<{ category: string; value: number }> };
    const m = computeFinance(data, currentOrg.id, currentOrg.currency);
    const wos = data.workOrders.filter((w) => w.orgId === currentOrg.id && w.status === "RESOLVED");
    const map = new Map<string, number>();
    wos.forEach((w) => map.set(w.category, (map.get(w.category) ?? 0) + w.actualCost));
    const eb = Array.from(map.entries()).map(([category, value]) => ({
      category: category.charAt(0) + category.slice(1).toLowerCase(),
      value,
    }));
    return { metrics: m, expenseByCategory: eb };
  }, [data, currentOrg]);

  if (!data || !currentOrg || !metrics) return null;
  const cur = currentOrg.currency;

  const totalExpenses = expenseByCategory.reduce((s, e) => s + e.value, 0);
  const noi = metrics.grossRentPotential - totalExpenses;
  const expenseRatio = metrics.grossRentPotential ? (totalExpenses / metrics.grossRentPotential) * 100 : 0;

  const exportCsv = () => {
    const rows = [["Reference", "Period", "Tenant", "Method", "Amount", "Currency", "PaidAt"]];
    data.payments
      .filter((p) => p.orgId === currentOrg.id)
      .forEach((p) => {
        const t = data.users.find((u) => u.id === p.tenantId);
        rows.push([p.reference, p.period, t?.name ?? "", p.method, String(p.amount), p.currency, p.paidAt]);
      });
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "estatepulse-financial-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    doc.setFillColor(15, 118, 110);
    doc.rect(0, 0, W, 90, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("EstatePulse", 48, 42);
    doc.setFontSize(12);
    doc.text(`${currentOrg.name} — Financial Statement`, 48, 62);
    doc.setTextColor(51, 65, 85);
    let y = 130;
    const rows: Array<[string, string]> = [
      ["Gross rent potential", formatMoney(metrics.grossRentPotential, cur)],
      ["Collected (current month)", formatMoney(metrics.collected, cur)],
      ["Outstanding arrears", formatMoney(metrics.outstanding, cur)],
      ["Operating expenses", formatMoney(totalExpenses, cur)],
      ["Net Operating Income (NOI)", formatMoney(noi, cur)],
      ["Expense ratio", `${expenseRatio.toFixed(1)}%`],
      ["Occupancy rate", `${metrics.occupancyRate.toFixed(0)}%`],
    ];
    rows.forEach(([k, v]) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(k, 48, y);
      doc.setFont("helvetica", "bold");
      doc.text(v, W - 48, y, { align: "right" });
      y += 26;
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(48, y + 6, W - 48, y + 6);
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated ${new Date().toLocaleString()} · EstatePulse Financial Engine`, 48, y + 24);
    doc.save("estatepulse-financial-statement.pdf");
  };

  const exportBatchStatement = () => {
    const period = new Date().toISOString().slice(0, 7);
    const rows = data.payments
      .filter((p) => p.orgId === currentOrg.id && p.status === "completed")
      .map((p) => {
        const tenant = data.users.find((u) => u.id === p.tenantId);
        const unit = data.units.find((u) => u.id === p.unitId);
        const property = unit ? data.properties.find((x) => x.id === unit.propertyId) : undefined;
        return { payment: p, tenant: tenant!, unit: unit!, propertyName: property?.name ?? "—" };
      })
      .filter((r) => r.tenant && r.unit);
    const doc = generateBatchStatementPdf({
      orgName: currentOrg.name,
      currency: currentOrg.currency,
      period,
      payments: rows,
      grossRentPotential: metrics.grossRentPotential,
      outstanding: metrics.outstanding,
    });
    downloadBatchPdf(doc, `estatepulse-batch-statement-${period}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Financial Intelligence</h1>
          <p className="text-sm text-slate-500">NOI, operating ratios, and exportable reporting.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button variant="outline" onClick={exportBatchStatement}>
            <ScrollText className="h-4 w-4" /> Batch statement
          </Button>
          <Button variant="outline" onClick={exportPdf}>
            <FileText className="h-4 w-4" /> Export PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Net Operating Income" value={formatMoney(noi, cur)} sub="Gross − opex" icon={<TrendingUp className="h-5 w-5" />} accent="teal" />
        <StatCard label="Operating expenses" value={formatMoney(totalExpenses, cur)} sub="Maintenance & repairs" icon={<TrendingDown className="h-5 w-5" />} accent="amber" />
        <StatCard label="Expense ratio" value={`${expenseRatio.toFixed(1)}%`} sub="Opex ÷ gross potential" icon={<PieChart className="h-5 w-5" />} accent="indigo" />
        <StatCard label="Outstanding arrears" value={formatMoney(metrics.outstanding, cur)} sub="Current month" icon={<BarChart3 className="h-5 w-5" />} accent="rose" />
      </div>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Maintenance expense breakdown</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={expenseByCategory} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="category" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={(v) => formatCompact(v, cur)} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(v) => formatMoney(Number(v), cur)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} name="Expense">
              {expenseByCategory.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
