"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Building2,
  ShieldCheck,
  HardHat,
  KeyRound,
  ChevronRight,
  Landmark,
  Smartphone,
  Lock,
  ArrowLeft,
  BadgeCheck,
  X,
  UserPlus,
  Eye,
  EyeOff,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Avatar } from "@/components/ui";
import { KYC_META } from "@/lib/verification";
import type { User, UserRole } from "@/types";

const PORTALS: Array<{
  role: UserRole;
  title: string;
  desc: string;
  icon: React.ReactNode;
  gradient: string;
}> = [
  {
    role: "landlord",
    title: "Landlord & Asset Manager",
    desc: "Portfolio metrics, leases, renewals, maintenance & finances",
    icon: <Building2 className="h-5 w-5" />,
    gradient: "from-teal-500 to-emerald-600",
  },
  {
    role: "tenant",
    title: "Tenant",
    desc: "Pay rent, view lease, submit maintenance requests",
    icon: <KeyRound className="h-5 w-5" />,
    gradient: "from-sky-500 to-indigo-600",
  },
  {
    role: "vendor",
    title: "Vendor & Contractor",
    desc: "Manage assigned work orders & submit invoices",
    icon: <HardHat className="h-5 w-5" />,
    gradient: "from-amber-500 to-orange-600",
  },
  {
    role: "superadmin",
    title: "Platform SuperAdmin",
    desc: "Organizations, subscriptions, audit logs & revenue",
    icon: <ShieldCheck className="h-5 w-5" />,
    gradient: "from-slate-700 to-slate-900",
  },
];

export function LoginScreen({ onBack, onSignup }: { onBack: () => void; onSignup: () => void }) {
  const { data, login } = useApp();
  const [pinUser, setPinUser] = useState<User | null>(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [showPin, setShowPin] = useState(false);

  if (!data) return null;

  const usersByRole = (role: UserRole) =>
    data.users.filter((u) => u.role === role);

  const attemptLogin = (u: User) => {
    if (u.role === "landlord") {
      setPinUser(u);
      setPin("");
      setPinError(false);
    } else {
      login(u.id);
    }
  };

  const submitPin = () => {
    if (pinUser && pin === pinUser.pin) {
      login(pinUser.id);
    } else {
      setPinError(true);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950">
      {/* backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-teal-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl" />
      </div>

        <div className="relative mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <p className="text-lg font-semibold text-white">EstatePulse</p>
              <p className="text-xs text-slate-400">Enterprise Property Management</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 sm:flex">
            <Smartphone className="h-3.5 w-3.5 text-teal-400" />
            Mobile Money · Cards · Bank · OHADA-compliant
          </div>
        </div>

        <div className="mb-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold text-white sm:text-4xl"
          >
            Choose your portal
          </motion.h1>
          <p className="mt-2 text-sm text-slate-400">
            Select a demo account to explore the EstatePulse platform experience.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PORTALS.map((portal, i) => {
            const users = usersByRole(portal.role);
            if (users.length === 0) return null;
            return (
              <motion.div
                key={portal.role}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur"
              >
                <div className={`bg-gradient-to-br ${portal.gradient} px-5 py-4`}>
                  <div className="flex items-center gap-2 text-white">
                    {portal.icon}
                    <span className="text-sm font-semibold">{portal.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-white/80">{portal.desc}</p>
                </div>
                <div className="divide-y divide-white/5">
                  {users.map((u: User) => {
                    const kyc = KYC_META[u.kycStatus ?? "unverified"];
                    return (
                      <button
                        key={u.id}
                        onClick={() => attemptLogin(u)}
                        className="group flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-white/10"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name} color={u.avatarColor} size={34} />
                          <div>
                            <p className="flex items-center gap-1.5 text-sm font-medium text-white">
                              {u.name}
                              {u.role === "landlord" && u.kycStatus === "verified" && (
                                <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />
                              )}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {u.vendorCategory ? u.vendorCategory : `@${u.username || u.email.split("@")[0]}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {u.role === "landlord" && (
                            <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${kyc.color}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${kyc.dot}`} />
                              {kyc.label}
                            </span>
                          )}
                          {u.role === "landlord" && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                          <ChevronRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-teal-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-6 py-4">
            <p className="text-sm text-slate-300">New tenant? Rent & pay securely.</p>
            <button
              onClick={onSignup}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-500"
            >
              <UserPlus className="h-4 w-4" /> Sign up
            </button>
          </div>
          <p className="text-center text-xs text-slate-500">
            © {new Date().getFullYear()} EstatePulse — Pan-African & international multi-tenant property management.
          </p>
        </div>
      </div>

      {/* PIN verification modal (landlord two-step login) */}
      {pinUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setPinUser(null)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Avatar name={pinUser.name} color={pinUser.avatarColor} size={40} />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{pinUser.name}</p>
                  <p className="text-xs text-slate-500">Landlord · secure login</p>
                </div>
              </div>
              <button onClick={() => setPinUser(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-xs text-teal-700">
              <Lock className="h-4 w-4" /> Enter your verification PIN to continue.
            </div>

            <div className="relative mt-4">
              <input
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setPinError(false); }}
                onKeyDown={(e) => e.key === "Enter" && submitPin()}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-center text-2xl tracking-[0.5em] outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                title={showPin ? "Hide PIN" : "Show PIN"}
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {pinError && (
              <p className="mt-2 text-center text-xs text-rose-600">Incorrect PIN — please try again.</p>
            )}

            <p className="mt-3 text-center text-[11px] text-slate-400">
              Demo PIN: <span className="font-mono font-semibold text-slate-600">1234</span>
            </p>

            <button
              onClick={submitPin}
              disabled={pin.length < 4}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" /> Verify & sign in
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
