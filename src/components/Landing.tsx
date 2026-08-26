"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Landmark,
  Building2,
  Search,
  FileSignature,
  Wallet,
  RefreshCw,
  ShieldCheck,
  Fingerprint,
  Smartphone,
  CreditCard,
  Globe2,
  BadgeCheck,
  MapPin,
  ArrowRight,
  Menu,
  X,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge } from "@/components/ui";
import type { Currency } from "@/types";

const NAV_LINKS = [
  { id: "features", label: "Features" },
  { id: "properties", label: "Properties" },
  { id: "process", label: "How it works" },
  { id: "security", label: "Security" },
  { id: "portals", label: "Portals" },
];

const PROCESS = [
  {
    icon: <Search className="h-6 w-6" />,
    title: "Browse & select property",
    desc: "Explore verified listings with transparent pricing across Pan-African markets — XAF, USD & EUR.",
  },
  {
    icon: <FileSignature className="h-6 w-6" />,
    title: "Verify & sign lease",
    desc: "Landlords complete KYC with national ID & title deeds. Tenants e-sign OHADA-compliant leases.",
  },
  {
    icon: <Wallet className="h-6 w-6" />,
    title: "Pay rent securely",
    desc: "One-click payments via MTN & Orange Mobile Money, CamerPay, cards (Stripe), or bank transfer.",
  },
  {
    icon: <RefreshCw className="h-6 w-6" />,
    title: "Manage & renew",
    desc: "Automated 60-day renewal engine, maintenance dispatch, and real-time financial intelligence.",
  },
];

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function Landing({ onLogin }: { onLogin: () => void }) {
  const { data } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const featured = useMemo(() => {
    if (!data) return [];
    return data.properties.slice(0, 6).map((p) => {
      const units = data.units.filter((u) => u.propertyId === p.id);
      const occupied = units.filter((u) => u.status === "occupied").length;
      const taken = units.length > 0 && occupied === units.length;
      const available = units.length === 0 || occupied < units.length;
      return { p, units, occupied, taken, available };
    });
  }, [data]);

  const totalUnits = data?.units.length ?? 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {/* ===== NAV ===== */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <button onClick={() => scrollTo("top")} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold text-white">EstatePulse</span>
          </button>

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((l) => (
              <button
                key={l.id}
                onClick={() => scrollTo(l.id)}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                {l.label}
              </button>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <button onClick={onLogin} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white">
              Sign in
            </button>
            <button
              onClick={onLogin}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-teal-600/25 transition hover:bg-teal-500"
            >
              Access portal <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button onClick={() => setMobileOpen((v) => !v)} className="rounded-lg p-2 text-slate-300 lg:hidden">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-white/10 px-6 py-3 lg:hidden">
            {NAV_LINKS.map((l) => (
              <button
                key={l.id}
                onClick={() => { scrollTo(l.id); setMobileOpen(false); }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-300 hover:bg-white/5"
              >
                {l.label}
              </button>
            ))}
            <button
              onClick={onLogin}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Access portal <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      {/* ===== HERO ===== */}
      <section id="top" className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-[32rem] w-[32rem] rounded-full bg-teal-500/20 blur-3xl" />
          <div className="absolute -right-32 top-40 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-6 py-20 text-center sm:py-28">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-4 py-1.5 text-xs font-medium text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" /> OHADA-compliant · Pan-African & international
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="mx-auto mt-6 max-w-4xl text-4xl font-bold leading-[1.1] text-white sm:text-6xl"
          >
            Modern property management for a{" "}
            <span className="bg-gradient-to-r from-teal-300 to-emerald-400 bg-clip-text text-transparent">borderless</span> real estate market
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="mx-auto mt-5 max-w-2xl text-lg text-slate-400"
          >
            The complete suite for landlords, tenants & vendors — automated renewals, mobile-money
            payments, maintenance dispatch, and verified financial intelligence.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              onClick={onLogin}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/30 transition hover:bg-teal-500"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollTo("properties")}
              className="flex items-center gap-2 rounded-xl border border-white/15 px-6 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              <Building2 className="h-4 w-4" /> Browse properties
            </button>
          </motion.div>

          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              [String(totalUnits), "Units managed"],
              [String(data?.properties.length ?? 0), "Properties"],
              [String(data?.payments.length ?? 0), "Transactions"],
              ["99.9%", "Uptime SLA"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-2xl font-bold text-white">{v}</p>
                <p className="mt-0.5 text-xs text-slate-400">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURED PROPERTIES ===== */}
      <section id="properties" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-400">Featured properties</p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Explore verified listings</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-400">
            Real portfolios across Douala, Yaoundé, Lagos & Kigali — with transparent pricing and live occupancy.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map(({ p, units, occupied, taken, available }) => {
            const org = data?.organizations.find((o) => o.id === p.orgId);
            const cur = (org?.currency ?? "XAF") as Currency;
            const price = p.price > 0 ? p.price : units.reduce((s, u) => s + u.monthlyRent, 0);
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition hover:border-teal-500/40"
              >
                <div className="relative h-48 overflow-hidden">
                  <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
                  <span
                    className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur ${
                      taken
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-sky-300 bg-sky-50 text-sky-700"
                    }`}
                  >
                    {taken ? "Taken" : "Available"}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-lg font-semibold text-white">{p.name}</p>
                    <p className="flex items-center gap-1 text-xs text-slate-300">
                      <MapPin className="h-3 w-3" /> {p.city}, {p.country}
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-bold text-white">
                        {cur === "USD" ? `$${(price / 1000).toFixed(0)}k` : cur === "EUR" ? `€${(price / 1000).toFixed(0)}k` : `${Math.round(price / 1000)}k FCFA`}
                        <span className="text-xs font-normal text-slate-400"> /mo</span>
                      </p>
                      <p className="text-xs text-slate-400">{p.type} · {p.yearBuilt}</p>
                    </div>
                    <Badge color={taken ? "emerald" : "sky"} dot>
                      {occupied}/{units.length} taken
                    </Badge>
                  </div>
                  <button
                    onClick={onLogin}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/10 py-2.5 text-sm font-medium text-teal-300 transition hover:bg-teal-500/20"
                  >
                    View details <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ===== PROCESS ===== */}
      <section id="process" className="border-y border-white/10 bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-teal-400">How it works</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">From property to payment</h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-400">A seamless four-step journey across the entire rental lifecycle.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="relative rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
                  {step.icon}
                </div>
                <span className="absolute right-5 top-5 text-4xl font-bold text-white/5">0{i + 1}</span>
                <h3 className="mt-4 text-base font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.desc}</p>
                {i < PROCESS.length - 1 && (
                  <ArrowRight className="absolute -right-4 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-teal-500/40 lg:block" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== SECURITY ===== */}
      <section id="security" className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-teal-400">Security & verification</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Every landlord is identity-verified</h2>
            <p className="mt-4 text-slate-400">
              Before any property is listed or a lease is countersigned, landlords complete a rigorous
              multi-document KYC check with national identity verification.
            </p>

            <div className="mt-6 space-y-3">
              {[
                { icon: <Fingerprint className="h-4 w-4" />, title: "National ID verification", desc: "Government-issued identity documents validated." },
                { icon: <BadgeCheck className="h-4 w-4" />, title: "Property title deeds", desc: "Proof of ownership (titre foncier) required per listing." },
                { icon: <Lock className="h-4 w-4" />, title: "Secure login & PIN", desc: "Two-step landlord access with verification codes." },
                { icon: <Globe2 className="h-4 w-4" />, title: "OHADA compliance", desc: "Legally sound contracts across member states." },
              ].map((f) => (
                <div key={f.title} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
                    {f.icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{f.title}</p>
                    <p className="text-xs text-slate-400">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-6">
            <div className="flex items-center gap-2 text-teal-300">
              <ShieldCheck className="h-5 w-5" />
              <p className="text-sm font-semibold">Landlord KYC verification</p>
            </div>
            <div className="mt-4 space-y-2.5">
              {[
                ["National ID card", "verified"],
                ["Property title deed", "verified"],
                ["Tax registration (NIU)", "verified"],
                ["Business license", "verified"],
                ["Proof of address", "pending"],
              ].map(([label, status]) => (
                <div key={label} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
                  <span className="text-sm text-slate-300">{label}</span>
                  {status === "verified" ? (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
                      <Lock className="h-3.5 w-3.5" /> Pending
                    </span>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Verified landlords display a green badge. Unverified accounts are restricted from listing
              properties and collecting payments.
            </p>
          </div>
        </div>
      </section>

      {/* ===== PAYMENTS ===== */}
      <section id="features" className="border-t border-white/10 bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-teal-400">Payments</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Multi-gateway mobile money & cards</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: <Smartphone className="h-6 w-6" />, label: "MTN Mobile Money", sub: "XAF / FCFA" },
              { icon: <Smartphone className="h-6 w-6" />, label: "Orange Money", sub: "XAF / FCFA" },
              { icon: <Globe2 className="h-6 w-6" />, label: "CamerPay", sub: "Instant API" },
              { icon: <CreditCard className="h-6 w-6" />, label: "Cards (Stripe)", sub: "USD / EUR" },
              { icon: <Landmark className="h-6 w-6" />, label: "Bank transfer", sub: "Direct wire" },
            ].map((m) => (
              <div key={m.label} className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 p-6 text-center transition hover:border-teal-500/40">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
                  {m.icon}
                </div>
                <p className="mt-3 text-sm font-semibold text-white">{m.label}</p>
                <p className="text-xs text-slate-400">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PORTALS / LOGIN ===== */}
      <section id="portals" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-400">Portals</p>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Access your workspace</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-400">Four dedicated portals for every role in your property ecosystem.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <Building2 className="h-5 w-5" />, title: "Landlord", desc: "Portfolios, leases, renewals & finances", grad: "from-teal-500 to-emerald-600" },
            { icon: <FileSignature className="h-5 w-5" />, title: "Tenant", desc: "Pay rent, e-sign & request maintenance", grad: "from-sky-500 to-indigo-600" },
            { icon: <Wallet className="h-5 w-5" />, title: "Vendor", desc: "Work orders & invoice submission", grad: "from-amber-500 to-orange-600" },
            { icon: <ShieldCheck className="h-5 w-5" />, title: "SuperAdmin", desc: "Platform oversight & verifications", grad: "from-slate-600 to-slate-800" },
          ].map((p) => (
            <button
              key={p.title}
              onClick={onLogin}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-left transition hover:border-teal-500/40"
            >
              <div className={`bg-gradient-to-br ${p.grad} px-5 py-4`}>
                <div className="flex items-center gap-2 text-white">
                  {p.icon}
                  <span className="text-sm font-semibold">{p.title} Portal</span>
                </div>
              </div>
              <div className="flex items-center justify-between px-5 py-4">
                <p className="text-xs text-slate-400">{p.desc}</p>
                <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-teal-400" />
              </div>
            </button>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-2xl border border-teal-500/20 bg-gradient-to-r from-teal-500/10 to-emerald-500/10 p-8 text-center">
          <p className="text-xl font-semibold text-white">Ready to manage your portfolio?</p>
          <button
            onClick={onLogin}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/30 transition hover:bg-teal-500"
          >
            Enter EstatePulse <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
                <Landmark className="h-4 w-4" />
              </div>
              <span className="font-semibold text-white">EstatePulse</span>
            </div>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
              {NAV_LINKS.map((l) => (
                <button key={l.id} onClick={() => scrollTo(l.id)} className="transition hover:text-white">
                  {l.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              © {new Date().getFullYear()} EstatePulse · Multi-tenant property management.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
