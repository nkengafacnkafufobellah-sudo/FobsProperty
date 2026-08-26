"use client";

import { useMemo, useState } from "react";
import { Plus, Download, Smartphone, CreditCard, Landmark, Zap } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button, Toggle } from "@/components/ui";
import { unitLabel } from "@/lib/selectors";
import { maskAccount } from "@/lib/paymentSecurity";
import { formatMoney } from "@/types";
import { PaymentModal } from "@/components/modals/PaymentModal";
import { generateReceiptPdf, downloadPdf } from "@/lib/receiptPdfGenerator";

const GATEWAY_ICONS: Record<string, React.ReactNode> = {
  MTN_MONEY: <Smartphone className="h-4 w-4" />,
  ORANGE_MONEY: <Smartphone className="h-4 w-4" />,
  CAMERPAY: <Zap className="h-4 w-4" />,
  STRIPE: <CreditCard className="h-4 w-4" />,
  BANK: <Landmark className="h-4 w-4" />,
};

const GATEWAY_COLORS: Record<string, string> = {
  MTN_MONEY: "bg-yellow-100 text-yellow-700",
  ORANGE_MONEY: "bg-orange-100 text-orange-700",
  CAMERPAY: "bg-emerald-100 text-emerald-700",
  STRIPE: "bg-indigo-100 text-indigo-700",
  BANK: "bg-slate-100 text-slate-700",
};

export function Payments() {
  const { data, currentOrg, toggleGateway } = useApp();
  const [payLeaseId, setPayLeaseId] = useState<number | null>(null);

  const payments = useMemo(
    () =>
      data && currentOrg
        ? data.payments.filter((p) => p.orgId === currentOrg.id).sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
        : [],
    [data, currentOrg],
  );
  const gateways = useMemo(
    () => (data && currentOrg ? data.gateways.filter((g) => g.orgId === currentOrg.id) : []),
    [data, currentOrg],
  );
  const settlementAccounts = useMemo(
    () => (data && currentOrg ? data.settlementAccounts.filter((s) => s.orgId === currentOrg.id) : []),
    [data, currentOrg],
  );

  if (!data || !currentOrg) return null;

  const cur = currentOrg.currency;
  const payLease = payLeaseId ? data.leases.find((l) => l.id === payLeaseId) ?? null : null;

  const downloadReceipt = (p: (typeof payments)[number]) => {
    const tenant = data.users.find((u) => u.id === p.tenantId);
    const unit = data.units.find((u) => u.id === p.unitId);
    const property = unit ? data.properties.find((x) => x.id === unit.propertyId) : undefined;
    if (!tenant || !unit || !property) return;
    const doc = generateReceiptPdf({
      payment: p,
      tenant,
      unit,
      propertyName: property.name,
      orgName: currentOrg.name,
    });
    downloadPdf(doc, `receipt-${p.reference}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Payments & Gateways</h1>
        <p className="text-sm text-slate-500">Record rent, download verified receipts, and manage payment gateways.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Transactions</h3>
            <Button size="sm" onClick={() => setPayLeaseId(data.leases[0]?.id ?? null)}>
              <Plus className="h-4 w-4" /> Record payment
            </Button>
          </div>
          <div className="max-h-[34rem] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-slate-500">
                <tr className="border-b border-slate-100">
                  <th className="px-3 py-3">Tenant</th>
                  <th className="px-3 py-3">Unit</th>
                  <th className="px-3 py-3">Period</th>
                  <th className="px-3 py-3">Method</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-3 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const tenant = data.users.find((u) => u.id === p.tenantId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-3 py-2.5 font-medium text-slate-900">{tenant?.name}</td>
                      <td className="px-3 py-2.5 text-slate-600">{unitLabel(data, p.unitId)}</td>
                      <td className="px-3 py-2.5 text-slate-600">{p.period}</td>
                      <td className="px-3 py-2.5">
                        <Badge color={p.method === "MTN_MONEY" ? "amber" : p.method === "ORANGE_MONEY" ? "rose" : p.method === "CAMERPAY" ? "emerald" : "indigo"}>
                          {p.method.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-emerald-600">{formatMoney(p.amount, cur)}</td>
                      <td className="px-3 py-2.5 text-right">
                        <button onClick={() => downloadReceipt(p)} className="text-slate-400 hover:text-teal-600">
                          <Download className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Payment gateways</h3>
          {gateways.map((g) => (
            <Card key={g.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${GATEWAY_COLORS[g.provider] ?? "bg-slate-100 text-slate-700"}`}>
                    {GATEWAY_ICONS[g.provider]}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{g.provider.replace("_", " ")}</p>
                    <p className="text-[11px] text-slate-500">
                      {Object.entries(g.config).filter(([k]) => k !== "apiKey" && k !== "publishableKey" && k !== "iban" && k !== "account").map(([k, v]) => `${k}: ${v}`).join(" · ")}
                    </p>
                  </div>
                </div>
                <Toggle checked={g.enabled} onChange={(v) => toggleGateway(g.id, v)} />
              </div>
            </Card>
          ))}
          <Card className="p-4">
            <h4 className="text-sm font-semibold text-slate-900">Instant verified receipts</h4>
            <p className="mt-1 text-xs text-slate-500">
              Every payment auto-generates a downloadable PDF receipt with a QR verification stamp and unique reference ID.
            </p>
          </Card>
        </div>
      </div>

      {/* Settlement accounts */}
      <Card className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <Landmark className="h-4 w-4 text-teal-600" />
          <h3 className="text-sm font-semibold text-slate-900">Settlement accounts</h3>
        </div>
        <p className="mb-4 text-xs text-slate-500">
          Collected funds are secured and settled directly into these accounts after automatic validation.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {settlementAccounts.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${GATEWAY_COLORS[a.provider] ?? "bg-slate-100 text-slate-700"}`}>
                  {GATEWAY_ICONS[a.provider]}
                </span>
                {a.isDefault && <Badge color="teal" dot>Default</Badge>}
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">{a.accountName}</p>
              <p className="text-xs text-slate-500">{a.bankName}</p>
              <p className="mt-1 font-mono text-xs text-slate-600">{maskAccount(a.accountNumber)}</p>
              <p className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">{a.currency}</p>
            </div>
          ))}
        </div>
      </Card>

      <PaymentModal open={payLeaseId !== null} onClose={() => setPayLeaseId(null)} lease={payLease} />
    </div>
  );
}
