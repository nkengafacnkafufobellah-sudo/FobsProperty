"use client";

import { useMemo, useState } from "react";
import { HardHat, CheckCircle2, Timer, ArrowRight, FileText } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button, StatCard, inputClass } from "@/components/ui";
import { unitLabel } from "@/lib/selectors";
import { formatMoney, STATUS_COLORS, type WorkOrderStatus } from "@/types";

const NEXT: Record<WorkOrderStatus, WorkOrderStatus> = {
  REPORTED: "ASSIGNED",
  ASSIGNED: "IN_PROGRESS",
  IN_PROGRESS: "PENDING_REVIEW",
  PENDING_REVIEW: "RESOLVED",
  RESOLVED: "RESOLVED",
};

export function VendorPortal() {
  const { data, currentUser, currentOrg, updateWorkOrder } = useApp();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [costs, setCosts] = useState<Record<number, number>>({});

  const vendor = useMemo(
    () => (data && currentUser ? data.vendors.find((v) => v.name === currentUser.name) ?? data.vendors.find((v) => v.category === currentUser.vendorCategory) : null),
    [data, currentUser],
  );

  const orders = useMemo(
    () => (data && vendor ? data.workOrders.filter((w) => w.vendorId === vendor.id) : []),
    [data, vendor],
  );

  if (!data || !currentUser || !currentOrg || !vendor) return null;
  const cur = currentOrg.currency;

  const open = orders.filter((w) => w.status !== "RESOLVED");
  const inProgress = orders.filter((w) => w.status === "IN_PROGRESS");
  const resolved = orders.filter((w) => w.status === "RESOLVED");
  const billed = resolved.reduce((s, w) => s + w.actualCost, 0);

  const advance = (id: number, status: WorkOrderStatus) => {
    const patch: { id: number; status: WorkOrderStatus; actualCost?: number } = { id, status: NEXT[status] };
    if (NEXT[status] === "RESOLVED") patch.actualCost = costs[id] ?? 0;
    updateWorkOrder(patch);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <HardHat className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{vendor.name}</h1>
          <p className="text-sm text-slate-500">{vendor.category} · {vendor.phone}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned" value={String(orders.length)} sub="Total work orders" icon={<HardHat className="h-5 w-5" />} accent="amber" />
        <StatCard label="In progress" value={String(inProgress.length)} sub="Currently working" icon={<Timer className="h-5 w-5" />} accent="indigo" />
        <StatCard label="Completed" value={String(resolved.length)} sub="Resolved & reviewed" icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Total billed" value={formatMoney(billed, cur)} sub={`${vendor.rating}★ rating`} icon={<FileText className="h-5 w-5" />} accent="teal" />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Assigned work orders</h3>
        {orders.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No work orders assigned yet.</p>}
        {orders.map((w) => {
          const tenant = data.users.find((u) => u.id === w.tenantId);
          return (
            <Card key={w.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{w.title}</p>
                  <p className="text-xs text-slate-500">{unitLabel(data, w.unitId)} · reported by {tenant?.name}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[w.status]}`}>
                  {w.status.replace("_", " ")}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="text-slate-400">Est.</span>
                  <span className="font-medium">{formatMoney(w.estimatedCost, cur)}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="text-slate-400">Actual</span>
                  {w.status === "IN_PROGRESS" || w.status === "PENDING_REVIEW" ? (
                    <input
                      type="number"
                      placeholder="Log cost"
                      value={costs[w.id] ?? ""}
                      onChange={(e) => setCosts((s) => ({ ...s, [w.id]: Number(e.target.value) }))}
                      className={`${inputClass} !w-32 !py-1`}
                    />
                  ) : (
                    <span className="font-medium">{formatMoney(w.actualCost, cur)}</span>
                  )}
                </div>
                {w.status !== "RESOLVED" && (
                  <div className="ml-auto flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setActiveId(activeId === w.id ? null : w.id)}>
                      Invoice
                    </Button>
                    <Button size="sm" onClick={() => advance(w.id, w.status)}>
                      {NEXT[w.status] === "RESOLVED" ? "Complete" : `→ ${NEXT[w.status].replace("_", " ")}`} <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              {activeId === w.id && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  <FileText className="h-4 w-4 text-teal-600" />
                  <div className="flex-1 text-xs text-slate-600">
                    Invoice #{w.id} prepared for {formatMoney(costs[w.id] ?? w.estimatedCost, cur)} — ready to submit to {currentOrg.name}.
                  </div>
                  <Badge color="emerald">Submitted</Badge>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
