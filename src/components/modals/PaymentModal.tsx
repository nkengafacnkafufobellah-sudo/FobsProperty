"use client";

import { useState } from "react";
import { Smartphone, CreditCard, Landmark, Zap, CheckCircle2, ShieldCheck, Loader2, Lock } from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { useToast } from "@/context/ToastContext";
import { Modal, Button, Field, inputClass } from "@/components/ui";
import { unitLabel } from "@/lib/selectors";
import { generateReceiptPdf, downloadPdf } from "@/lib/receiptPdfGenerator";
import { maskAccount } from "@/lib/paymentSecurity";
import type { Lease, PaymentMethod } from "@/types";
import { formatMoney } from "@/types";

// UI method id → gateway provider (cards route through Stripe)
const PROVIDER_MAP: Record<PaymentMethod, string> = {
  MTN_MONEY: "MTN_MONEY",
  ORANGE_MONEY: "ORANGE_MONEY",
  CAMERPAY: "CAMERPAY",
  CARD: "STRIPE",
  BANK: "BANK",
};

const METHODS: Array<{ id: PaymentMethod; label: string; sub: string; icon: React.ReactNode; color: string }> = [
  { id: "MTN_MONEY", label: "MTN Mobile Money", sub: "XAF / FCFA", icon: <Smartphone className="h-5 w-5" />, color: "bg-yellow-100 text-yellow-700" },
  { id: "ORANGE_MONEY", label: "Orange Money", sub: "XAF / FCFA", icon: <Smartphone className="h-5 w-5" />, color: "bg-orange-100 text-orange-700" },
  { id: "CAMERPAY", label: "CamerPay Instant", sub: "XAF / FCFA", icon: <Zap className="h-5 w-5" />, color: "bg-emerald-100 text-emerald-700" },
  { id: "CARD", label: "Credit / Debit Card", sub: "Stripe", icon: <CreditCard className="h-5 w-5" />, color: "bg-indigo-100 text-indigo-700" },
  { id: "BANK", label: "Bank Wire / Transfer", sub: "Direct deposit", icon: <Landmark className="h-5 w-5" />, color: "bg-slate-100 text-slate-700" },
];

export function PaymentModal({
  open,
  onClose,
  lease,
  defaultAmount,
}: {
  open: boolean;
  onClose: () => void;
  lease: Lease | null;
  defaultAmount?: number;
}) {
  const { data, currentOrg, processSecurePayment } = useApp();
  const { toast } = useToast();
  const [method, setMethod] = useState<PaymentMethod>("MTN_MONEY");
  const [amount, setAmount] = useState<number>(defaultAmount ?? 0);
  const [stage, setStage] = useState<"idle" | "initiate" | "process" | "validate" | "done">("idle");
  const [reference, setReference] = useState<string | null>(null);
  const [settlement, setSettlement] = useState<{ accountName: string; accountNumber: string; bankName: string } | null>(null);
  const [fee, setFee] = useState<number>(0);
  const [payError, setPayError] = useState<string | null>(null);

  if (!data || !lease) return null;

  const unit = data.units.find((u) => u.id === lease.unitId);
  const property = unit ? data.properties.find((p) => p.id === unit.propertyId) : undefined;
  const tenant = data.users.find((u) => u.id === lease.tenantId);

  const provider = PROVIDER_MAP[method];

  const handlePay = async () => {
    setPayError(null);
    setStage("initiate");
    await new Promise((r) => setTimeout(r, 450));
    setStage("process");
    await new Promise((r) => setTimeout(r, 550));
    setStage("validate");
    const res = await processSecurePayment({ leaseId: lease.id, amount, provider });
    if (!res.ok) {
      setStage("idle");
      setPayError(res.error ?? "Payment failed");
      return;
    }
    setReference(res.reference ?? "EP-00000000");
    setSettlement(res.settlement ?? null);
    setFee(res.fee ?? 0);
    setStage("done");
    toast("Payment validated & settled securely", "success");

    // generate & download receipt
    if (tenant && unit && property && currentOrg) {
      const doc = generateReceiptPdf({
        payment: {
          id: Date.now(),
          orgId: lease.orgId,
          leaseId: lease.id,
          tenantId: tenant.id,
          unitId: unit.id,
          amount,
          currency: lease.currency,
          method,
          status: "completed",
          reference: res.reference ?? "EP-00000000",
          period: new Date().toISOString().slice(0, 7),
          paidAt: new Date().toISOString(),
        },
        tenant,
        unit,
        propertyName: property.name,
        orgName: currentOrg.name,
      });
      downloadPdf(doc, `receipt-${res.reference ?? "payment"}.pdf`);
    }
    confetti({ particleCount: 90, spread: 60, origin: { y: 0.6 } });
  };

  const isProcessing = stage !== "idle" && stage !== "done";

  return (
    <Modal open={open} onClose={onClose} title="Secure Rent Payment">
      {stage === "done" && reference ? (
        <div className="flex flex-col items-center py-6 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          <h4 className="mt-4 text-lg font-semibold text-slate-900">Payment validated & settled</h4>
          <p className="mt-1 text-sm text-slate-500">
            {formatMoney(amount, lease.currency)} via {method.replace("_", " ")} · receipt downloaded.
          </p>

          <div className="mt-4 w-full space-y-2 text-left">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
              <span className="text-xs text-slate-500">Reference</span>
              <span className="font-mono text-xs font-semibold text-slate-900">{reference}</span>
            </div>
            {settlement && (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="text-xs text-slate-500">Settled to</span>
                <span className="text-right text-xs font-medium text-slate-900">
                  {settlement.accountName} · {maskAccount(settlement.accountNumber)}
                </span>
              </div>
            )}
            {fee > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="text-xs text-slate-500">Gateway fee</span>
                <span className="text-xs font-medium text-slate-900">{formatMoney(fee, lease.currency)}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
            <ShieldCheck className="h-4 w-4" /> Auto-validated & funds secured to settlement account
          </div>

          <Button className="mt-5" onClick={onClose}>Done</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            <p className="font-medium text-slate-900">{unitLabel(data, lease.unitId)}</p>
            <p className="text-xs text-slate-500">
              Tenant: {tenant?.name} · Monthly rent {formatMoney(lease.monthlyRent, lease.currency)}
            </p>
          </div>

          <Field label="Amount to pay">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className={inputClass}
            />
          </Field>

          <div>
            <p className="mb-2 text-xs font-medium text-slate-600">Payment method</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMethod(m.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    method === m.id ? "border-teal-500 bg-teal-50" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${m.color}`}>{m.icon}</span>
                  <span>
                    <span className="block text-sm font-medium text-slate-900">{m.label}</span>
                    <span className="block text-[11px] text-slate-500">{m.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {payError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{payError}</p>
          )}

          {isProcessing && (
            <div className="space-y-2 rounded-xl border border-teal-100 bg-teal-50/50 p-3">
              {[
                { id: "initiate", label: "Initiating secure transaction…" },
                { id: "process", label: "Gateway authorization…" },
                { id: "validate", label: "Auto-validating & settling…" },
              ].map((s) => {
                const order = { initiate: 0, process: 1, validate: 2 } as const;
                const stageOrder = order[stage] ?? 0;
                const reached = stageOrder > order[s.id as "initiate" | "process" | "validate"];
                return (
                  <div key={s.id} className="flex items-center gap-2 text-xs">
                    {reached ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-500" />
                    )}
                    <span className={reached ? "text-slate-500" : "text-slate-700"}>{s.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
            <Lock className="h-3.5 w-3.5" /> Secured end-to-end — funds settle directly to the configured account.
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={onClose} disabled={isProcessing}>Cancel</Button>
            <Button onClick={handlePay} disabled={isProcessing || amount <= 0}>
              {isProcessing ? "Processing…" : `Pay ${formatMoney(amount || 0, lease.currency)}`}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
