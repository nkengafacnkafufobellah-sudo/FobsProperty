"use client";

import { useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  AlertOctagon,
  Building2,
  CalendarClock,
  BellRing,
  Upload,
  RefreshCw,
  ArrowRight,
  Fingerprint,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { StatCard, Card, Badge, Button } from "@/components/ui";
import { computeFinance, daysUntil, unitLabel } from "@/lib/selectors";
import { formatMoney, formatCompact } from "@/types";
import { RenewalModal } from "@/components/modals/RenewalModal";
import { ReminderModal } from "@/components/modals/ReminderModal";
import { ImportModal } from "@/components/modals/ImportModal";

const PIE_COLORS = ["#f59e0b", "#fb923c", "#10b981", "#6366f1", "#64748b"];

export function Dashboard({ onNavigate }: { onNavigate?: (id: string) => void }) {
  const { data, currentOrg, currentUser } = useApp();
  const [renewOpen, setRenewOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const metrics = useMemo(
    () => (data && currentOrg ? computeFinance(data, currentOrg.id, currentOrg.currency) : null),
    [data, currentOrg],
  );

  const expiring = useMemo(
    () =>
      data && currentOrg
        ? data.leases
            .filter((l) => l.orgId === currentOrg.id)
            .filter((l) => {
              const d = daysUntil(l.endDate);
              return d >= 0 && d <= 60;
            })
            .sort((a, b) => daysUntil(a.endDate) - daysUntil(b.endDate))
        : [],
    [data, currentOrg],
  );

  const recentPayments = useMemo(
    () =>
      data && currentOrg
        ? data.payments
            .filter((p) => p.orgId === currentOrg.id)
            .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
            .slice(0, 6)
        : [],
    [data, currentOrg],
  );

  if (!data || !currentOrg || !metrics || !currentUser) return null;

  const cur = currentOrg.currency;

  return (
    <div className="space-y-6">
      {currentUser.kycStatus !== "verified" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Fingerprint className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Complete your identity verification</p>
              <p className="mt-0.5 text-xs text-slate-600">
                Submit your national ID, property title deeds and tax documents to unlock full listing & payment features.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => onNavigate?.("verification")}>
            Verify now <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Good day, {currentUser.name.split(" ")[0]} 👋</h1>
          <p className="text-sm text-slate-500">Here's your portfolio performance overview.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setReminderOpen(true)}>
            <BellRing className="h-4 w-4" /> Send reminders
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" /> Import CSV
          </Button>
          <Button onClick={() => setRenewOpen(true)} disabled={expiring.length === 0}>
            <RefreshCw className="h-4 w-4" /> Renew expiring ({expiring.length})
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Gross rent potential" value={formatMoney(metrics.grossRentPotential, cur)} sub={`${metrics.totalUnits} units · ${metrics.occupiedUnits} occupied`} icon={<Wallet className="h-5 w-5" />} accent="teal" />
        <StatCard label="Collection rate" value={`${metrics.collectionRate.toFixed(0)}%`} sub={`${formatMoney(metrics.collected, cur)} collected this month`} icon={<TrendingUp className="h-5 w-5" />} accent="emerald" />
        <StatCard label="Vacancy loss" value={formatMoney(metrics.vacancyLoss, cur)} sub={`${metrics.vacantUnits} vacant units`} icon={<AlertOctagon className="h-5 w-5" />} accent="rose" />
        <StatCard label="Occupancy rate" value={`${metrics.occupancyRate.toFixed(0)}%`} sub={`${metrics.openWorkOrders} open work orders`} icon={<Building2 className="h-5 w-5" />} accent="indigo" />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Cash flow trend</h3>
              <p className="text-xs text-slate-500">Collected vs. expected (6 months)</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={metrics.monthlyCashflow} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="collected" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f766e" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => formatCompact(v, cur)} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => formatMoney(Number(v), cur)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
              <Area type="monotone" dataKey="expected" stroke="#cbd5e1" strokeDasharray="4 4" fill="none" name="Expected" />
              <Area type="monotone" dataKey="collected" stroke="#0f766e" strokeWidth={2.5} fill="url(#collected)" name="Collected" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900">Payment methods</h3>
          <p className="text-xs text-slate-500">Collected by gateway</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={metrics.methodBreakdown} dataKey="value" nameKey="method" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {metrics.methodBreakdown.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v, n) => [formatMoney(Number(v), cur), String(n).replace("_", " ")]} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {metrics.methodBreakdown.map((m, i) => (
              <span key={m.method} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                {m.method.replace("_", " ")}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Expiring leases + recent payments */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarClock className="h-4 w-4 text-amber-500" /> Expiring within 60 days
            </h3>
            <Button size="sm" variant="ghost" onClick={() => setRenewOpen(true)} disabled={expiring.length === 0}>
              Renew all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="space-y-2">
            {expiring.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No leases expiring soon 🎉</p>}
            {expiring.map((l) => {
              const days = daysUntil(l.endDate);
              const tenant = data.users.find((u) => u.id === l.tenantId);
              return (
                <div key={l.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{unitLabel(data, l.unitId)}</p>
                    <p className="text-xs text-slate-500">{tenant?.name} · {formatMoney(l.monthlyRent, cur)}</p>
                  </div>
                  <div className="text-right">
                    <Badge color={days <= 30 ? "rose" : "amber"}>{days}d left</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Recent payments</h3>
          <div className="space-y-1">
            {recentPayments.map((p) => {
              const tenant = data.users.find((u) => u.id === p.tenantId);
              return (
                <div key={p.id} className="flex items-center justify-between rounded-lg px-2 py-2 hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{tenant?.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.period} · {p.method.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-emerald-600">{formatMoney(p.amount, cur)}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Property performance */}
      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Property performance</h3>
        <div className="space-y-2">
          {data.properties
            .filter((p) => p.orgId === currentOrg.id)
            .map((p) => {
              const pUnits = data.units.filter((u) => u.propertyId === p.id);
              const occ = pUnits.filter((u) => u.status === "occupied").length;
              const rate = pUnits.length ? (occ / pUnits.length) * 100 : 0;
              const gross = pUnits.reduce((s, u) => s + u.monthlyRent, 0);
              return (
                <div key={p.id} className="flex items-center gap-4 rounded-xl border border-slate-100 px-4 py-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                    <p className="text-[11px] text-slate-500">{p.city} · {pUnits.length} units</p>
                  </div>
                  <div className="hidden w-32 sm:block">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${rate === 100 ? "bg-emerald-500" : rate >= 60 ? "bg-teal-500" : "bg-amber-500"}`}
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                    <p className="mt-1 text-right text-[10px] text-slate-500">{rate.toFixed(0)}% occupied</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatMoney(gross, cur)}</p>
                    <p className="text-[10px] text-slate-500">gross /mo</p>
                  </div>
                </div>
              );
            })}
        </div>
      </Card>

      <RenewalModal open={renewOpen} onClose={() => setRenewOpen(false)} leaseIds={expiring.map((l) => l.id)} />
      <ReminderModal open={reminderOpen} onClose={() => setReminderOpen(false)} count={expiring.length || metrics.activeLeases} />
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
