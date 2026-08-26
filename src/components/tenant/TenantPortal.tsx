"use client";

import { useMemo, useRef, useState } from "react";
import { KeyRound, CalendarClock, Wallet, Wrench, Download, Plus, Home, FileSignature, CheckCircle2, IdCard, Upload, BadgeCheck, AtSign, Mail, FileText } from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button, StatCard } from "@/components/ui";
import { unitLabel, daysUntil, computeLeaseStatus } from "@/lib/selectors";
import { formatMoney, STATUS_COLORS } from "@/types";
import { PaymentModal } from "@/components/modals/PaymentModal";
import { WorkOrderModal } from "@/components/modals/WorkOrderModal";
import { generateReceiptPdf, downloadPdf } from "@/lib/receiptPdfGenerator";
import { generateInvoicePdf, downloadPdf as downloadInvoicePdf } from "@/lib/invoicePdfGenerator";

export function TenantPortal() {
  const { data, currentUser, currentOrg, signLease, submitTenantNationalId } = useApp();
  const [payOpen, setPayOpen] = useState(false);
  const [woOpen, setWoOpen] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const [idFile, setIdFile] = useState<string>("");
  const idFileRef = useRef<HTMLInputElement>(null);

  const hasNationalId = useMemo(
    () =>
      data && currentUser
        ? data.verificationDocs.some((d) => d.userId === currentUser.id && d.docType === "NATIONAL_ID")
        : false,
    [data, currentUser],
  );

  const lease = useMemo(
    () => data && currentUser ? data.leases.find((l) => l.tenantId === currentUser.id) ?? null : null,
    [data, currentUser],
  );
  const payments = useMemo(
    () => (data && currentUser ? data.payments.filter((p) => p.tenantId === currentUser.id).sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()) : []),
    [data, currentUser],
  );
  const workOrders = useMemo(
    () => (data && currentUser ? data.workOrders.filter((w) => w.tenantId === currentUser.id) : []),
    [data, currentUser],
  );

  if (!data || !currentUser || !currentOrg) return null;

  // No lease yet — show onboarding empty state
  if (!lease) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {currentUser.name.split(" ")[0]} 👋</h1>
          <p className="text-sm text-slate-500">You don't have an active lease yet.</p>
        </div>
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <Home className="h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">No property assigned</p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Your landlord will assign a unit to your account, or select a property during signup to start
            a lease immediately and pay rent.
          </p>
        </Card>
      </div>
    );
  }

  const unit = data.units.find((u) => u.id === lease.unitId);
  const property = unit ? data.properties.find((p) => p.id === unit.propertyId) : undefined;
  const cur = currentOrg.currency;
  const days = daysUntil(lease.endDate);
  const status = computeLeaseStatus(lease.endDate);
  const lastPayment = payments[0];
  const nextDue = new Date();
  nextDue.setDate(1);
  nextDue.setMonth(nextDue.getMonth() + 1);

  const downloadReceipt = (p: (typeof payments)[number]) => {
    if (!unit || !property) return;
    const doc = generateReceiptPdf({
      payment: p,
      tenant: currentUser,
      unit,
      propertyName: property.name,
      orgName: currentOrg.name,
    });
    downloadPdf(doc, `receipt-${p.reference}.pdf`);
  };

  const downloadInvoice = () => {
    if (!unit || !property) return;
    const period = nextDue.toISOString().slice(0, 7);
    const invoiceNumber = `INV-${lease.id}-${period.replace("-", "")}`;
    const doc = generateInvoicePdf({
      invoiceNumber,
      lease,
      tenant: currentUser,
      unit,
      property,
      orgName: currentOrg.name,
      period,
      dueDate: nextDue.toLocaleDateString("en-GB"),
      lineItems: [
        { description: `Monthly rent — ${property.name} · Unit ${unit.unitNumber}`, amount: lease.monthlyRent },
      ],
      currency: currentOrg.currency,
    });
    downloadInvoicePdf(doc, `invoice-${invoiceNumber.toLowerCase()}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {currentUser.name.split(" ")[0]} 👋</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1"><AtSign className="h-3.5 w-3.5" />@{currentUser.username}</span>
            {currentUser.emailVerified && (
              <span className="flex items-center gap-1 text-emerald-600"><BadgeCheck className="h-3.5 w-3.5" /> Email verified</span>
            )}
          </p>
          <p className="text-sm text-slate-500">
            <Home className="mr-1 inline h-3.5 w-3.5" />
            {unit?.unitNumber} · {property?.name}, {property?.city}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadInvoice}>
            <FileText className="h-4 w-4" /> Invoice
          </Button>
          <Button onClick={() => setPayOpen(true)}>
            <Wallet className="h-4 w-4" /> Pay rent now
          </Button>
        </div>
      </div>

      {lease.signedStatus === "PENDING_SIGNATURE" && !hasNationalId && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <IdCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">National ID required to sign</p>
              <p className="mt-0.5 text-xs text-slate-600">
                Submit your National ID to e-sign your lease renewal. This document is verified by the platform.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={idFileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setIdFile(f.name);
                  submitTenantNationalId(currentUser.id, f.name);
                }
              }}
            />
            <Button onClick={() => idFileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Upload National ID
            </Button>
          </div>
        </div>
      )}

      {lease.signedStatus === "PENDING_SIGNATURE" && hasNationalId && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <FileSignature className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Lease renewal awaiting your signature</p>
              <p className="mt-0.5 text-xs text-slate-600">
                Your landlord generated a renewal extension at {formatMoney(lease.monthlyRent, cur)}/month. Review and e-sign to confirm.
              </p>
              {signError && <p className="mt-1 text-xs text-rose-600">{signError}</p>}
            </div>
          </div>
          <Button
            onClick={async () => {
              setSigning(true);
              setSignError(null);
              const res = await signLease(lease.id, currentUser.name);
              setSigning(false);
              if (res.ok) confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
              else setSignError(res.error ?? "Unable to sign. Please try again.");
            }}
            disabled={signing}
          >
            {signing ? "Signing…" : (<><CheckCircle2 className="h-4 w-4" /> Accept & Sign</>)}
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly rent" value={formatMoney(lease.monthlyRent, cur)} sub={`Due 1st of ${nextDue.toLocaleDateString("en-GB", { month: "long" })}`} icon={<Wallet className="h-5 w-5" />} accent="teal" />
        <StatCard label="Lease status" value={status === "active" ? "Active" : status === "expiring" ? "Expiring" : "Expired"} sub={`${days} days remaining`} icon={<KeyRound className="h-5 w-5" />} accent={status === "expiring" ? "amber" : "emerald"} />
        <StatCard label="Last payment" value={lastPayment ? formatMoney(lastPayment.amount, cur) : "—"} sub={lastPayment ? lastPayment.period : "No payments yet"} icon={<CalendarClock className="h-5 w-5" />} accent="indigo" />
        <StatCard label="Open work orders" value={String(workOrders.filter((w) => w.status !== "RESOLVED").length)} sub={`${workOrders.length} total`} icon={<Wrench className="h-5 w-5" />} accent="rose" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">My payments</h3>
          </div>
          <div className="space-y-2">
            {payments.slice(0, 6).map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">{formatMoney(p.amount, cur)}</p>
                  <p className="text-[11px] text-slate-500">{p.period} · {p.method.replace("_", " ")}</p>
                </div>
                <button onClick={() => downloadReceipt(p)} className="flex items-center gap-1 text-xs text-teal-600 hover:underline">
                  <Download className="h-3.5 w-3.5" /> Receipt
                </button>
              </div>
            ))}
            {payments.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No payments yet</p>}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Maintenance requests</h3>
            <Button size="sm" variant="outline" onClick={() => setWoOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New request
            </Button>
          </div>
          <div className="space-y-2">
            {workOrders.map((w) => (
              <div key={w.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">{w.title}</p>
                  <p className="text-[11px] text-slate-500">{new Date(w.reportedAt).toLocaleDateString()}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[w.status]}`}>
                  {w.status.replace("_", " ")}
                </span>
              </div>
            ))}
            {workOrders.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No maintenance requests</p>}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Lease details</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[11px] text-slate-500">Term</p>
            <p className="text-sm font-medium text-slate-900">
              {new Date(lease.startDate).toLocaleDateString("en-GB")} → {new Date(lease.endDate).toLocaleDateString("en-GB")}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Security deposit</p>
            <p className="text-sm font-medium text-slate-900">{formatMoney(lease.securityDeposit, cur)}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Unit layout</p>
            <p className="text-sm font-medium text-slate-900">{unit?.layout} · {unit?.sqm} m²</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Signature status</p>
            <Badge color={lease.signedStatus === "COUNTERSIGNED" ? "teal" : lease.signedStatus === "SIGNED" ? "emerald" : "amber"} dot>
              {lease.signedStatus.replace("_", " ")}
            </Badge>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">National ID</p>
            {hasNationalId ? (
              <Badge color="teal" dot>On file</Badge>
            ) : (
              <button
                onClick={() => idFileRef.current?.click()}
                className="text-sm font-medium text-teal-600 hover:underline"
              >
                Submit ID
              </button>
            )}
          </div>
        </div>
      </Card>

      {unit && (
        <PaymentModal open={payOpen} onClose={() => setPayOpen(false)} lease={lease} defaultAmount={lease.monthlyRent} />
      )}
      {unit && (
        <WorkOrderModal
          open={woOpen}
          onClose={() => setWoOpen(false)}
          unitId={unit.id}
          tenantId={currentUser.id}
          propertyId={unit.propertyId}
        />
      )}
    </div>
  );
}
