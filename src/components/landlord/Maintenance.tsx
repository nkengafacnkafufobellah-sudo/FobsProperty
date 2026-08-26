"use client";

import { useMemo, useState } from "react";
import { Wrench, ArrowRight, CheckCircle2, HardHat } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button, inputClass } from "@/components/ui";
import { unitLabel, WO_PIPELINE } from "@/lib/selectors";
import { formatMoney, STATUS_COLORS, type WorkOrderStatus } from "@/types";

const NEXT: Record<WorkOrderStatus, WorkOrderStatus> = {
  REPORTED: "ASSIGNED",
  ASSIGNED: "IN_PROGRESS",
  IN_PROGRESS: "PENDING_REVIEW",
  PENDING_REVIEW: "RESOLVED",
  RESOLVED: "RESOLVED",
};

export function Maintenance() {
  const { data, currentOrg, updateWorkOrder } = useApp();
  const [selected, setSelected] = useState<number | null>(null);

  const orders = useMemo(
    () => (data && currentOrg ? data.workOrders.filter((w) => w.orgId === currentOrg.id) : []),
    [data, currentOrg],
  );

  if (!data || !currentOrg) return null;

  const cur = currentOrg.currency;
  const advance = async (id: number, status: WorkOrderStatus) => {
    const next = NEXT[status];
    await updateWorkOrder({ id, status: next });
  };

  const selectedWo = selected ? orders.find((w) => w.id === selected) : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Wrench className="h-6 w-6 text-teal-600" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Maintenance Dispatch</h1>
          <p className="text-sm text-slate-500">Track work orders across the full lifecycle pipeline.</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {WO_PIPELINE.map((stage) => {
          const stageOrders = orders.filter((w) => w.status === stage);
          return (
            <div key={stage} className="rounded-2xl bg-slate-50/80 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[stage]}`}>
                  {stage.replace("_", " ")}
                </span>
                <span className="text-xs font-semibold text-slate-500">{stageOrders.length}</span>
              </div>
              <div className="space-y-2">
                {stageOrders.map((w) => {
                  const vendor = w.vendorId ? data.vendors.find((v) => v.id === w.vendorId) : null;
                  const tenant = data.users.find((u) => u.id === w.tenantId);
                  return (
                    <Card key={w.id} onClick={() => setSelected(w.id)} className="cursor-pointer p-3 transition hover:shadow-md">
                      <p className="text-xs font-semibold text-slate-900">{w.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{unitLabel(data, w.unitId)}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <Badge color={w.priority === "URGENT" ? "rose" : w.priority === "HIGH" ? "amber" : "slate"}>{w.priority}</Badge>
                        {vendor ? <span className="text-[10px] text-slate-400">{vendor.name}</span> : <span className="text-[10px] text-slate-400">Unassigned</span>}
                      </div>
                    </Card>
                  );
                })}
                {stageOrders.length === 0 && <p className="py-4 text-center text-[11px] text-slate-400">Empty</p>}
              </div>
            </div>
          );
        })}
      </div>

      {selectedWo && (
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">{selectedWo.title}</h3>
              <p className="text-sm text-slate-500">{unitLabel(data, selectedWo.unitId)} · {selectedWo.category}</p>
            </div>
            <Badge color={selectedWo.priority === "URGENT" ? "rose" : selectedWo.priority === "HIGH" ? "amber" : "slate"}>
              {selectedWo.priority} priority
            </Badge>
          </div>
          <p className="mt-3 text-sm text-slate-600">{selectedWo.description}</p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] text-slate-500">Estimated cost</p>
              <p className="text-sm font-semibold text-slate-900">{formatMoney(selectedWo.estimatedCost, cur)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] text-slate-500">Actual cost</p>
              <p className="text-sm font-semibold text-slate-900">{formatMoney(selectedWo.actualCost, cur)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] text-slate-500">Reported</p>
              <p className="text-sm font-semibold text-slate-900">{new Date(selectedWo.reportedAt).toLocaleDateString()}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] text-slate-500">Status</p>
              <p className="text-sm font-semibold text-slate-900">{selectedWo.status.replace("_", " ")}</p>
            </div>
          </div>

          {/* Vendor assignment */}
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <HardHat className="h-4 w-4" />
            </div>
            <div className="min-w-[14rem] flex-1">
              <p className="text-[11px] font-medium text-slate-500">Assigned vendor</p>
              <select
                value={selectedWo.vendorId ?? ""}
                onChange={(e) => {
                  const vendorId = e.target.value ? Number(e.target.value) : null;
                  updateWorkOrder({ id: selectedWo.id, vendorId });
                }}
                className={`${inputClass} mt-1`}
              >
                <option value="">— Unassigned —</option>
                {data.vendors
                  .filter((v) => v.orgId === currentOrg.id)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} · {v.category} · {v.rating}★
                    </option>
                  ))}
              </select>
            </div>
            <div className="text-xs text-slate-400">
              {selectedWo.vendorId
                ? `Assigned to ${data.vendors.find((v) => v.id === selectedWo.vendorId)?.name}`
                : "No vendor assigned yet"}
            </div>
          </div>

          {selectedWo.status !== "RESOLVED" ? (
            <div className="mt-4 flex justify-end">
              <Button onClick={() => advance(selectedWo.id, selectedWo.status)}>
                Advance to {NEXT[selectedWo.status].replace("_", " ")} <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="mt-4 flex justify-end text-emerald-600">
              <CheckCircle2 className="h-4 w-4" /> Resolved
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
