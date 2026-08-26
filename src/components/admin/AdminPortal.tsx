"use client";

import { useMemo, useState } from "react";
import { Building2, CreditCard, ScrollText, Globe, DollarSign, Activity, Fingerprint, CheckCircle2, XCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Card, Badge, StatCard, Button } from "@/components/ui";
import { formatMoney } from "@/types";
import { DOC_TYPE_LABEL, KYC_META } from "@/lib/verification";

export function AdminPortal() {
  const { data, setVerificationStatus } = useApp();
  const [tab, setTab] = useState<"orgs" | "subs" | "audit" | "verify">("orgs");

  const stats = useMemo(() => {
    if (!data) return null;
    const totalRent = data.leases.reduce((s, l) => s + l.monthlyRent, 0);
    const totalCollected = data.payments.filter((p) => p.status === "completed").reduce((s, p) => s + p.amount, 0);
    const mrr = data.subscriptions.reduce((s, sub) => s + sub.priceMonthly, 0);
    return { totalRent, totalCollected, mrr };
  }, [data]);

  if (!data || !stats) return null;

  const tierColor = (t: string) => (t === "enterprise" ? "teal" : t === "pro" ? "indigo" : "slate");
  const statusColor = (s: string) => (s === "active" ? "emerald" : s === "trial" ? "amber" : "rose");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
        <p className="text-sm text-slate-500">Cross-organization oversight, subscriptions, and audit trails.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Organizations" value={String(data.organizations.length)} sub="Active SaaS tenants" icon={<Building2 className="h-5 w-5" />} accent="teal" />
        <StatCard label="Monthly recurring revenue" value={`$${stats.mrr}`} sub="Across all tiers" icon={<DollarSign className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Rent under management" value={formatMoney(stats.totalRent, "USD")} sub="Gross potential" icon={<Globe className="h-5 w-5" />} accent="indigo" />
        <StatCard label="Transactions processed" value={String(data.payments.length)} sub={`${formatMoney(stats.totalCollected, "USD")} collected`} icon={<Activity className="h-5 w-5" />} accent="amber" />
      </div>

      <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm sm:w-fit">
        {([["orgs", "Organizations"], ["subs", "Subscriptions"], ["audit", "Audit log"], ["verify", "Verifications"]] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${tab === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "orgs" && (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Country</th>
                <th className="px-5 py-3">Currency</th>
                <th className="px-5 py-3">Tier</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Units</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.organizations.map((o) => {
                const unitCount = data.units.filter((u) => u.orgId === o.id).length;
                return (
                  <tr key={o.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-slate-900">{o.name}</td>
                    <td className="px-5 py-3 text-slate-600">{o.country}</td>
                    <td className="px-5 py-3 text-slate-600">{o.currency}</td>
                    <td className="px-5 py-3"><Badge color={tierColor(o.tier)}>{o.tier}</Badge></td>
                    <td className="px-5 py-3"><Badge color={statusColor(o.status)} dot>{o.status}</Badge></td>
                    <td className="px-5 py-3 text-right text-slate-600">{unitCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "subs" && (
        <div className="grid gap-4 sm:grid-cols-3">
          {data.subscriptions.map((s) => {
            const org = data.organizations.find((o) => o.id === s.orgId);
            return (
              <Card key={s.orgId} className="p-5">
                <div className="flex items-center justify-between">
                  <Badge color={tierColor(s.tier)}>{s.tier.toUpperCase()}</Badge>
                  <CreditCard className="h-4 w-4 text-slate-400" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">{org?.name}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  ${s.priceMonthly}<span className="text-sm font-normal text-slate-500">/mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">Since {new Date(s.since).toLocaleDateString("en-GB")}</p>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "verify" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-teal-600" />
            <p className="text-sm font-semibold text-slate-900">
              Landlord KYC verifications ({data.verificationDocs.filter((d) => d.status === "pending").length} pending)
            </p>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Landlord</th>
                  <th className="px-5 py-3">Document</th>
                  <th className="px-5 py-3">File</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.verificationDocs
                  .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
                  .map((d) => {
                    const user = data.users.find((u) => u.id === d.userId);
                    const meta = KYC_META[d.status];
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 font-medium text-slate-900">{user?.name}</td>
                        <td className="px-5 py-3 text-slate-600">{DOC_TYPE_LABEL[d.docType] ?? d.docType}</td>
                        <td className="px-5 py-3 font-mono text-[11px] text-slate-500">{d.fileName}</td>
                        <td className="px-5 py-3 text-slate-600">{new Date(d.submittedAt).toLocaleDateString()}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.color}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} /> {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          {d.status === "pending" ? (
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="outline" onClick={() => setVerificationStatus(d.id, "pending")}>
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </Button>
                              <Button size="sm" onClick={() => setVerificationStatus(d.id, "verified")}>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                              </Button>
                            </div>
                          ) : (
                            <div className="flex justify-end">
                              <Button size="sm" variant="ghost" onClick={() => setVerificationStatus(d.id, "pending")}>
                                Reopen
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "audit" && (
        <Card className="p-2">
          <div className="space-y-1">
            {data.auditLogs
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((a) => (
                <div key={a.id} className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50">
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <ScrollText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900">
                      <span className="font-medium">{a.actorName}</span> {a.action.toLowerCase()} <span className="text-slate-500">· {a.entity}</span>
                    </p>
                    <p className="text-xs text-slate-500">{a.details}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">{new Date(a.createdAt).toLocaleString()}</span>
                </div>
              ))}
          </div>
        </Card>
      )}
    </div>
  );
}
