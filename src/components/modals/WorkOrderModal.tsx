"use client";

import { useState } from "react";
import { Camera, CheckCircle2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { Modal, Button, Field, inputClass } from "@/components/ui";
import { unitLabel } from "@/lib/selectors";
import type { WorkOrderPriority } from "@/types";

const CATEGORIES = ["ELECTRICIAN", "PLUMBER", "HVAC", "GENERAL", "CARPENTER", "PAINTER"];
const PRIORITIES: WorkOrderPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export function WorkOrderModal({
  open,
  onClose,
  unitId,
  tenantId,
  propertyId,
}: {
  open: boolean;
  onClose: () => void;
  unitId: number;
  tenantId: number;
  propertyId: number;
}) {
  const { data, createWorkOrder } = useApp();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("PLUMBER");
  const [priority, setPriority] = useState<WorkOrderPriority>("MEDIUM");
  const [description, setDescription] = useState("");
  const [done, setDone] = useState(false);

  if (!data) return null;

  const submit = async () => {
    if (!title.trim()) return;
    await createWorkOrder({ propertyId, unitId, tenantId, title, category, priority, description });
    setDone(true);
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
    setTimeout(() => {
      onClose();
      setDone(false);
      setTitle("");
      setDescription("");
    }, 800);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Maintenance Request">
      {done ? (
        <div className="flex flex-col items-center py-10 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          <h4 className="mt-4 text-lg font-semibold text-slate-900">Work order submitted</h4>
          <p className="mt-1 text-sm text-slate-500">Status: REPORTED — a vendor will be assigned shortly.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            Reporting for <span className="font-semibold text-slate-900">{unitLabel(data, unitId)}</span>
          </div>

          <Field label="Issue title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="e.g. Leaking bathroom faucet" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </Field>
            <Field label="Priority">
              <select value={priority} onChange={(e) => setPriority(e.target.value as WorkOrderPriority)} className={inputClass}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Description">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={inputClass}
              placeholder="Describe the issue in detail…"
            />
          </Field>

          <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-3 text-sm text-slate-500 hover:bg-slate-50">
            <Camera className="h-4 w-4" /> Attach photo
          </button>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={submit} disabled={!title.trim()}>Submit request</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
