"use client";

import { useMemo, useState } from "react";
import { RefreshCw, FileSignature } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button } from "@/components/ui";
import { daysUntil, computeLeaseStatus, unitLabel } from "@/lib/selectors";
import { formatMoney } from "@/types";
import { RenewalModal } from "@/components/modals/RenewalModal";

function statusBadge(status: ReturnType<typeof computeLeaseStatus>) {
  if (status === "expired") return <Badge color="rose" dot>Expired</Badge>;
  if (status === "expiring") return <Badge color="amber" dot>Expiring</Badge>;
  return <Badge color="emerald" dot>Active</Badge>;
}

function sigBadge(s: string) {
  if (s === "COUNTERSIGNED") return <Badge color="teal">Countersigned</Badge>;
  if (s === "SIGNED") return <Badge color="emerald">Signed</Badge>;
  return <Badge color="amber">Pending signature</Badge>;
}

export function Leases() {
  const { data, currentOrg } = useApp();
  const [renewIds, setRenewIds] = useState<number[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "expiring" | "expired">("all");

  const leases = useMemo(
    () => (data && currentOrg ? data.leases.filter((l) => l.orgId === currentOrg.id) : []),
    [data, currentOrg],
  );

  if (!data || !currentOrg) return null;

  const cur = currentOrg.currency;
  const filtered = leases.filter((l) => {
    if (filter === "all") return true;
    return computeLeaseStatus(l.endDate) === filter;
  });

  const expiring = leases.filter((l) => computeLeaseStatus(l.endDate) === "expiring");
  const tabs: Array<{ id: typeof filter; label: string; count: number }> = [
    { id: "all", label: "All", count: leases.length },
    { id: "active", label: "Active", count: leases.filter((l) => computeLeaseStatus(l.endDate) === "active").length },
    { id: "expiring", label: "Expiring", count: expiring.length },
    { id: "expired", label: "Expired", count: leases.filter((l) => computeLeaseStatus(l.endDate) === "expired").length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lease Management</h1>
          <p className="text-sm text-slate-500">Track tenancies, renewals, and e-signature status.</p>
        </div>
        <Button onClick={() => setRenewIds(expiring.map((l) => l.id))} disabled={expiring.length === 0}>
          <RefreshCw className="h-4 w-4" /> Batch renew ({expiring.length})
        </Button>
      </div>

      <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm sm:w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${filter === t.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            {t.label} <span className="text-xs opacity-60">({t.count})</span>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Tenant</th>
              <th className="px-5 py-3">Unit</th>
              <th className="px-5 py-3">Term</th>
              <th className="px-5 py-3">Days left</th>
              <th className="px-5 py-3 text-right">Monthly rent</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Signature</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((l) => {
              const tenant = data.users.find((u) => u.id === l.tenantId);
              const days = daysUntil(l.endDate);
              const status = computeLeaseStatus(l.endDate);
              return (
                <tr key={l.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-medium text-slate-900">{tenant?.name}</td>
                  <td className="px-5 py-3 text-slate-600">{unitLabel(data, l.unitId)}</td>
                  <td className="px-5 py-3 text-slate-600">
                    {new Date(l.startDate).toLocaleDateString("en-GB", { month: "short", year: "numeric" })} → {new Date(l.endDate).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
                  </td>
                  <td className="px-5 py-3">
                    <span className={days < 0 ? "text-rose-600" : days <= 30 ? "text-amber-600" : "text-slate-600"}>
                      {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-medium text-slate-900">{formatMoney(l.monthlyRent, cur)}</td>
                  <td className="px-5 py-3">{statusBadge(status)}</td>
                  <td className="px-5 py-3">{sigBadge(l.signedStatus)}</td>
                  <td className="px-5 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => setRenewIds([l.id])}>
                      <FileSignature className="h-3.5 w-3.5" /> Renew
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <RenewalModal open={renewIds.length > 0} onClose={() => setRenewIds([])} leaseIds={renewIds} />
    </div>
  );
}
