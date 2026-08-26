"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Landmark,
  UserPlus,
  KeyRound,
  Mail,
  Phone,
  Building2,
  CheckCircle2,
  Lock,
  AtSign,
  BadgeCheck,
  Upload,
  IdCard,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Field, inputClass, Button } from "@/components/ui";
import { formatMoney, LAYOUT_LABELS } from "@/types";

const input = `${inputClass} !pl-9 !bg-slate-900 !border-white/15 !text-white`;
const inputLight = `${inputClass} !bg-slate-900 !border-white/15 !text-white`;

export function SignupScreen({ onBack }: { onBack: () => void }) {
  const { data, signupTenant, verifyEmail, login } = useApp();

  // Step 1 — account details
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [unitId, setUnitId] = useState<number>(0);
  const [nationalIdFile, setNationalIdFile] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 2 — email verification
  const [step, setStep] = useState<1 | 2>(1);
  const [pendingUserId, setPendingUserId] = useState<number | null>(null);
  const [demoCode, setDemoCode] = useState<string>("");
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  const vacantUnits = useMemo(() => {
    if (!data) return [];
    return data.units
      .filter((u) => u.status === "vacant")
      .map((u) => {
        const prop = data.properties.find((p) => p.id === u.propertyId);
        const org = data.organizations.find((o) => o.id === u.orgId);
        return { u, prop, org };
      });
  }, [data]);

  if (!data) return null;

  const handleFile = (file: File | undefined) => {
    if (file) setNationalIdFile(file.name);
  };

  const submit = async () => {
    setError(null);
    if (!username.trim() || !name.trim() || !email.trim() || !phone.trim() || !password) {
      setError("Please complete all fields.");
      return;
    }
    if (!/^[a-z0-9._-]+$/.test(username.trim().toLowerCase())) {
      setError("Username may only contain letters, numbers, dots, dashes and underscores.");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }
    if (unitId && !nationalIdFile) {
      setError("A National ID is required to sign property documents.");
      return;
    }

    setSubmitting(true);
    const res = await signupTenant({
      username: username.trim().toLowerCase(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      unitId,
      nationalIdFile,
    });
    setSubmitting(false);

    if (res.ok && res.userId) {
      setPendingUserId(res.userId);
      setDemoCode(res.emailCode ?? "");
      setCode("");
      setStep(2);
    } else {
      setError(res.error ?? "Signup failed. Please try again.");
    }
  };

  const confirmEmail = async () => {
    if (!pendingUserId) return;
    setVerifying(true);
    const ok = await verifyEmail(pendingUserId, code);
    setVerifying(false);
    if (ok) {
      login(pendingUserId);
    } else {
      setError("Invalid verification code. Please try again.");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[26rem] w-[26rem] rounded-full bg-teal-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[26rem] w-[26rem] rounded-full bg-indigo-500/20 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-xl px-6 py-12">
        <div className="mb-8 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <span className="font-semibold text-white">EstatePulse</span>
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-6 flex items-center justify-center gap-3">
          {[1, 2].map((s) => (
            <div key={s} className="flex items-center gap-3">
              <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${step >= s ? "bg-teal-500 text-white" : "bg-white/10 text-slate-400"}`}>
                {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
              </div>
              {s === 1 && <div className={`h-px w-10 ${step > 1 ? "bg-teal-500" : "bg-white/10"}`} />}
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur">
          {step === 1 ? (
            <>
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-white">Tenant signup</h1>
                  <p className="text-sm text-slate-400">Create your account to start renting & paying securely.</p>
                </div>
              </div>

              <div className="space-y-4">
                <Field label="Username *">
                  <div className="relative">
                    <AtSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={username} onChange={(e) => setUsername(e.target.value)} className={input} placeholder="your.username" />
                  </div>
                </Field>
                <Field label="Full name *">
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder="e.g. Awa Diallo" />
                  </div>
                </Field>
                <Field label="Email * (used for verification)">
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder="you@email.com" />
                  </div>
                </Field>
                <Field label="Phone *">
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} className={input} placeholder="+237 6 00 00 00 00" />
                  </div>
                </Field>
                <Field label="Password * (min. 4 characters)">
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${input} !pr-11`}
                      placeholder="Create a password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>

                <Field label="Select a property to rent (optional)">
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <select value={unitId} onChange={(e) => setUnitId(Number(e.target.value))} className={`${inputLight} !pl-9`}>
                      <option value={0}>No property — just create an account</option>
                      {vacantUnits.map(({ u, prop, org }) => (
                        <option key={u.id} value={u.id}>
                          {prop?.name} · Unit {u.unitNumber} · {LAYOUT_LABELS[u.layout]} · {formatMoney(u.monthlyRent, org?.currency ?? "XAF")}/mo
                        </option>
                      ))}
                    </select>
                  </div>
                </Field>

                {unitId > 0 && (
                  <Field label="National ID (required to sign property documents)">
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="flex w-full items-center gap-3 rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-3 text-left transition hover:border-teal-400/50 hover:bg-white/10"
                    >
                      {nationalIdFile ? (
                        <>
                          <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-400" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm text-white">{nationalIdFile}</span>
                            <span className="text-[11px] text-slate-400">Uploaded — will be verified by the platform</span>
                          </span>
                        </>
                      ) : (
                        <>
                          <IdCard className="h-5 w-5 shrink-0 text-slate-400" />
                          <span>
                            <span className="block text-sm text-slate-300">Upload National ID</span>
                            <span className="text-[11px] text-slate-500">Government-issued identity document</span>
                          </span>
                          <Upload className="ml-auto h-4 w-4 shrink-0 text-teal-400" />
                        </>
                      )}
                    </button>
                    <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
                  </Field>
                )}

                {error && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>
                )}

                <Button onClick={submit} disabled={submitting} className="w-full" size="lg">
                  {submitting ? "Creating account…" : "Create account & continue"}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
                  <Lock className="h-3 w-3" /> By signing up you agree to OHADA-compliant tenancy terms.
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center py-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-300">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-white">Verify your email</h1>
              <p className="mt-2 max-w-sm text-sm text-slate-400">
                We sent a 6-digit verification code to <span className="font-medium text-teal-300">{email}</span>. Enter it below to activate your account.
              </p>

              <div className="mt-4 rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-2.5 text-sm">
                <span className="text-slate-400">Demo code: </span>
                <span className="font-mono text-lg font-bold tracking-[0.3em] text-teal-300">{demoCode}</span>
              </div>

              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                placeholder="••••••"
                className="mt-4 w-48 rounded-xl border border-white/15 bg-slate-900 px-4 py-3 text-center text-2xl tracking-[0.5em] text-white outline-none transition focus:border-teal-500"
              />

              {error && (
                <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>
              )}

              <Button onClick={confirmEmail} disabled={verifying || code.length < 6} className="mt-5 w-full" size="lg">
                {verifying ? "Verifying…" : "Verify & enter dashboard"}
              </Button>

              <button onClick={() => setStep(1)} className="mt-3 text-xs text-slate-400 hover:text-white">
                ← Back to account details
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
