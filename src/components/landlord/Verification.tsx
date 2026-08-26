"use client";

import { useMemo, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  BadgeCheck,
  Upload,
  FileText,
  CheckCircle2,
  Clock,
  Lock,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { Card, Badge, Button } from "@/components/ui";
import {
  DOC_TYPE_LABEL,
  DOC_TYPE_DESC,
  KYC_META,
  REQUIRED_DOC_TYPES,
} from "@/lib/verification";

export function Verification() {
  const { data, currentUser, currentOrg, submitVerification } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const docs = useMemo(
    () =>
      data && currentUser
        ? data.verificationDocs.filter((d) => d.userId === currentUser.id)
        : [],
    [data, currentUser],
  );

  if (!data || !currentUser || !currentOrg) return null;

  const kyc = KYC_META[currentUser.kycStatus ?? "unverified"];
  const docTypes = new Set(docs.map((d) => d.docType));
  const missing = REQUIRED_DOC_TYPES.filter((t) => !docTypes.has(t));
  const allVerified = docs.length > 0 && docs.every((d) => d.status === "verified");

  const handleSubmit = async () => {
    setSubmitting(true);
    const res = await submitVerification(currentUser.id);
    setSubmitting(false);
    if (res.ok) {
      setJustSubmitted(true);
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      setTimeout(() => setJustSubmitted(false), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-teal-600" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Identity & Security Verification</h1>
          <p className="text-sm text-slate-500">Landlord KYC, property title, and national identification checks.</p>
        </div>
      </div>

      {/* Status banner */}
      <div className={`rounded-2xl border p-5 ${allVerified ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${allVerified ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"}`}>
              {allVerified ? <ShieldCheck className="h-6 w-6" /> : <ShieldAlert className="h-6 w-6" />}
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">
                {allVerified ? "Fully verified landlord" : "Verification in progress"}
              </p>
              <p className="text-sm text-slate-600">
                {allVerified
                  ? "Your identity, title deeds and tax documents are verified. You can list properties and collect payments."
                  : `${docs.length} of ${REQUIRED_DOC_TYPES.length} required documents submitted. Complete your KYC to unlock full listing & payment features.`}
              </p>
            </div>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${kyc.color}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${kyc.dot}`} /> {kyc.label}
          </span>
        </div>
      </div>

      {/* Documents grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {REQUIRED_DOC_TYPES.map((t) => {
          const doc = docs.find((d) => d.docType === t);
          const status = doc?.status ?? "unverified";
          const sMeta = KYC_META[status];
          return (
            <Card key={t} className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${doc ? "bg-teal-50 text-teal-600" : "bg-slate-100 text-slate-400"}`}>
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{DOC_TYPE_LABEL[t]}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{DOC_TYPE_DESC[t]}</p>
                    {doc && <p className="mt-1 font-mono text-[11px] text-slate-400">{doc.fileName}</p>}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${sMeta.color}`}>
                  {status === "verified" ? <CheckCircle2 className="h-3 w-3" /> : status === "pending" ? <Clock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {sMeta.label}
                </span>
                <span className="text-[11px] text-slate-400">
                  {doc ? `Submitted ${new Date(doc.submittedAt).toLocaleDateString()}` : "Not submitted"}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Submit CTA */}
      {!allVerified && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {justSubmitted ? "Documents submitted for review!" : "Submit your verification documents"}
                </p>
                <p className="text-xs text-slate-500">
                  {missing.length > 0
                    ? `${missing.length} required document(s) missing: ${missing.map((m) => DOC_TYPE_LABEL[m]).join(", ")}.`
                    : "Your documents are pending review by the platform administrator."}
                </p>
              </div>
            </div>
            <Button onClick={handleSubmit} disabled={submitting || justSubmitted}>
              {justSubmitted ? (<><CheckCircle2 className="h-4 w-4" /> Submitted</>) : submitting ? "Submitting…" : (<><Upload className="h-4 w-4" /> Submit documents</>)}
            </Button>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <BadgeCheck className="h-4 w-4 text-emerald-500" /> What verification unlocks
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            "List properties with a verified badge",
            "Collect rent via mobile money & cards",
            "Counter-sign legally binding OHADA leases",
          ].map((t) => (
            <div key={t} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {t}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
