"use client";

import { useEffect, useMemo, useState } from "react";
import { FileDown, Eye, Send, Sparkles, CheckCircle2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { useToast } from "@/context/ToastContext";
import { Modal, Button, Badge } from "@/components/ui";
import { daysUntil, unitLabel } from "@/lib/selectors";
import {
  generateLeaseRenewalPdf,
  downloadPdf,
  pdfBlobUrl,
} from "@/lib/leaseRenewalPdfGenerator";
import type { RenewalModel, Lease } from "@/types";
import { formatMoney } from "@/types";

const MODELS: Array<{ id: RenewalModel; label: string; rate: number; desc: string }> = [
  { id: "FREEZE", label: "0% Freeze", rate: 0, desc: "No change" },
  { id: "PLUS3", label: "+3% Standard", rate: 0.03, desc: "Standard" },
  { id: "PLUS5", label: "+5% Inflation", rate: 0.05, desc: "Inflation" },
  { id: "PLUS8", label: "+8% Market", rate: 0.08, desc: "Market" },
];

function computeNewRent(lease: Lease, model: RenewalModel, custom: number): number {
  if (model === "CUSTOM") return custom || lease.monthlyRent;
  const m = MODELS.find((x) => x.id === model);
  return Math.round(lease.monthlyRent * (1 + (m?.rate ?? 0)));
}

export function RenewalModal({
  open,
  onClose,
  leaseIds,
}: {
  open: boolean;
  onClose: () => void;
  leaseIds: number[];
}) {
  const { data, currentUser, currentOrg, renewLeases } = useApp();
  const { toast } = useToast();
  const [models, setModels] = useState<Record<number, RenewalModel>>({});
  const [customs, setCustoms] = useState<Record<number, number>>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const leases = useMemo(
    () => (data ? leaseIds.map((id) => data.leases.find((l) => l.id === id)!).filter(Boolean) : []),
    [data, leaseIds],
  );

  useEffect(() => {
    if (open) {
      setPreviewUrl(null);
      setDone(false);
      setModels({});
      setCustoms({});
    }
  }, [open]);

  if (!data || !currentUser || !currentOrg) return null;

  const modelFor = (l: Lease): RenewalModel => models[l.id] ?? "FREEZE";
  const newRentFor = (l: Lease) => computeNewRent(l, modelFor(l), customs[l.id] ?? l.monthlyRent);

  const buildPdf = (l: Lease) => {
    const unit = data.units.find((u) => u.id === l.unitId)!;
    const property = data.properties.find((p) => p.id === l.propertyId)!;
    const tenant = data.users.find((u) => u.id === l.tenantId)!;
    const m = MODELS.find((x) => x.id === modelFor(l));
    return generateLeaseRenewalPdf({
      lease: l,
      property,
      unit,
      tenant,
      landlord: currentUser,
      orgName: currentOrg.name,
      model: modelFor(l) === "CUSTOM" ? "Custom rate" : m?.label ?? "—",
      newMonthlyRent: newRentFor(l),
      currency: l.currency,
    });
  };

  const handlePreview = () => {
    if (leases[0]) setPreviewUrl(pdfBlobUrl(buildPdf(leases[0])));
  };

  const handleDownload = () => {
    if (leases[0]) downloadPdf(buildPdf(leases[0]), `renewal-lease-${leases[0].id}.pdf`);
  };

  const handleConfirm = async () => {
    const specs = leases.map((l) => ({
      leaseId: l.id,
      newMonthlyRent: newRentFor(l),
      model: modelFor(l),
    }));
    const ok = await renewLeases(specs);
    if (ok) {
      setDone(true);
      toast(`${leases.length} lease${leases.length > 1 ? "s" : ""} renewed successfully`, "success");
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      setTimeout(onClose, 900);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Automated Lease Renewal Engine" wide>
      {done ? (
        <div className="flex flex-col items-center py-12 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          <h4 className="mt-4 text-lg font-semibold text-slate-900">Renewals generated!</h4>
          <p className="mt-1 text-sm text-slate-500">
            {leases.length} lease{leases.length > 1 ? "s" : ""} renewed · OHADA contracts queued for e-signature.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            {leases.length} lease{leases.length > 1 ? "s" : ""} expiring within 60 days. Select an adjustment model per
            tenancy, then preview the auto-populated OHADA extension contract.
          </p>

          <div className="space-y-3">
            {leases.map((l) => {
              const unit = data.units.find((u) => u.id === l.unitId);
              const tenant = data.users.find((u) => u.id === l.tenantId);
              const days = daysUntil(l.endDate);
              return (
                <div key={l.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{unitLabel(data, l.unitId)}</p>
                      <p className="text-xs text-slate-500">
                        {tenant?.name} · current {formatMoney(l.monthlyRent, l.currency)}
                      </p>
                    </div>
                    <Badge color={days <= 30 ? "rose" : "amber"} dot>
                      {days} days left
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {MODELS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setModels((s) => ({ ...s, [l.id]: m.id }))}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                          modelFor(l) === m.id
                            ? "border-teal-500 bg-teal-50 text-teal-700"
                            : "border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                    <button
                      onClick={() => setModels((s) => ({ ...s, [l.id]: "CUSTOM" }))}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        modelFor(l) === "CUSTOM"
                          ? "border-teal-500 bg-teal-50 text-teal-700"
                          : "border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      Custom
                    </button>
                  </div>

                  {modelFor(l) === "CUSTOM" && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="number"
                        value={customs[l.id] ?? l.monthlyRent}
                        onChange={(e) => setCustoms((s) => ({ ...s, [l.id]: Number(e.target.value) }))}
                        className="w-40 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                      <span className="text-xs text-slate-500">{l.currency} / month</span>
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="text-xs text-slate-500">Revised monthly rent</span>
                    <span className="text-sm font-semibold text-teal-700">
                      {formatMoney(newRentFor(l), l.currency)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {previewUrl && (
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <iframe src={previewUrl} className="h-[28rem] w-full" title="PDF preview" />
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={handlePreview}>
              <Eye className="h-4 w-4" /> Preview PDF
            </Button>
            <Button variant="outline" onClick={handleDownload}>
              <FileDown className="h-4 w-4" /> Download
            </Button>
            <Button onClick={handleConfirm}>
              <Sparkles className="h-4 w-4" /> Generate & Queue for Signature
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
