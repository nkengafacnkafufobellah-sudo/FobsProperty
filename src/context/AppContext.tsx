"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  BootstrapData,
  User,
  Organization,
  Payment,
  WorkOrder,
} from "@/types";
import type { ImportRow } from "@/lib/csvPropertyImporter";

interface RenewalSpec {
  leaseId: number;
  newMonthlyRent: number;
  model: string;
}

interface PropertyInput {
  name: string;
  address: string;
  city: string;
  country: string;
  type: string;
  yearBuilt: number;
  imageUrl: string;
  price: number;
}

interface AppContextValue {
  data: BootstrapData | null;
  loading: boolean;
  error: string | null;
  currentUser: User | null;
  currentOrg: Organization | null;
  login: (userId: number) => void;
  logout: () => void;
  refresh: () => Promise<void>;
  renewLeases: (specs: RenewalSpec[]) => Promise<boolean>;
  recordPayment: (p: {
    leaseId: number;
    amount: number;
    method: string;
    period?: string;
  }) => Promise<{ ok: boolean; reference?: string }>;
  processSecurePayment: (p: {
    leaseId: number;
    amount: number;
    provider: string;
    period?: string;
  }) => Promise<{
    ok: boolean;
    reference?: string;
    error?: string;
    step?: string;
    settlement?: { accountName: string; accountNumber: string; bankName: string };
    fee?: number;
  }>;
  createWorkOrder: (wo: {
    propertyId: number;
    unitId: number;
    tenantId: number;
    title: string;
    description: string;
    category: string;
    priority: string;
    vendorId?: number | null;
  }) => Promise<boolean>;
  updateWorkOrder: (patch: Partial<WorkOrder> & { id: number }) => Promise<boolean>;
  importRows: (rows: ImportRow[]) => Promise<{ ok: boolean; created?: number; properties?: number }>;
  toggleGateway: (id: number, enabled: boolean) => Promise<boolean>;
  createProperty: (p: PropertyInput) => Promise<boolean>;
  updateProperty: (id: number, p: Partial<PropertyInput>) => Promise<boolean>;
  deleteProperty: (id: number) => Promise<boolean>;
  signLease: (leaseId: number, party?: string) => Promise<{ ok: boolean; error?: string }>;
  submitVerification: (userId: number) => Promise<{ ok: boolean; submitted?: number }>;
  setVerificationStatus: (id: number, status: "verified" | "pending") => Promise<boolean>;
  signupTenant: (input: {
    username: string;
    name: string;
    email: string;
    phone: string;
    password: string;
    unitId: number;
    nationalIdFile?: string;
  }) => Promise<{ ok: boolean; userId?: number; emailCode?: string; error?: string }>;
  verifyEmail: (userId: number, code: string) => Promise<boolean>;
  submitTenantNationalId: (userId: number, fileName: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

// Allow native (Capacitor) and static builds to target a hosted API.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

async function post(url: string, body: unknown) {
  const res = await fetch(apiUrl(url), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function patch(url: string, body: unknown) {
  const res = await fetch(apiUrl(url), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function del(url: string, body: unknown) {
  const res = await fetch(apiUrl(url), {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/bootstrap"));
      const json = await res.json();
      if (json.ok) {
        setData(json.data);
        setError(null);
      } else {
        setError(json.error ?? "Failed to load");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const currentUser = useMemo(
    () => data?.users.find((u) => u.id === currentUserId) ?? null,
    [data, currentUserId],
  );

  const currentOrg = useMemo(
    () => data?.organizations.find((o) => o.id === currentUser?.orgId) ?? null,
    [data, currentUser],
  );

  const login = useCallback((userId: number) => {
    setCurrentUserId(userId);
  }, []);

  const logout = useCallback(() => {
    setCurrentUserId(null);
  }, []);

  const renewLeases = useCallback(
    async (specs: RenewalSpec[]) => {
      const json = await post("/api/leases/renew", { renewals: specs });
      if (json.ok) setData(json.data);
      return json.ok === true;
    },
    [],
  );

  const recordPayment = useCallback(
    async (p: { leaseId: number; amount: number; method: string; period?: string }) => {
      const json = await post("/api/payments", p);
      if (json.ok) setData(json.data);
      return { ok: json.ok === true, reference: json.reference as string | undefined };
    },
    [],
  );

  // Full secure payment lifecycle: initiate → process → auto-validate → settle.
  const processSecurePayment = useCallback(
    async (p: { leaseId: number; amount: number; provider: string; period?: string }) => {
      // 1. Initiate
      const init = await post("/api/payments/initiate", p);
      if (!init.ok) return { ok: false, error: init.error ?? "Failed to initiate", step: "initiate" };
      const transactionId = init.transaction?.id as number;

      // 2. Process (gateway authorization)
      const proc = await post("/api/payments/process", { transactionId });
      if (!proc.ok) return { ok: false, error: proc.error ?? "Gateway declined", step: "process" };

      // 3. Auto-validate & settle
      const verify = await post("/api/payments/verify", { transactionId });
      if (!verify.ok) return { ok: false, error: verify.error ?? "Validation failed", step: "verify" };
      if (verify.data) setData(verify.data);

      return {
        ok: true,
        reference: verify.reference as string,
        fee: verify.fee as number,
        settlement: verify.settlement as { accountName: string; accountNumber: string; bankName: string } | undefined,
      };
    },
    [],
  );

  const createWorkOrder = useCallback(
    async (wo: {
      propertyId: number;
      unitId: number;
      tenantId: number;
      title: string;
      description: string;
      category: string;
      priority: string;
      vendorId?: number | null;
    }) => {
      const json = await post("/api/work-orders", { ...wo, orgId: currentUser?.orgId ?? 1 });
      if (json.ok) setData(json.data);
      return json.ok === true;
    },
    [currentUser],
  );

  const updateWorkOrder = useCallback(
    async (patchBody: Partial<WorkOrder> & { id: number }) => {
      const json = await patch("/api/work-orders", patchBody);
      if (json.ok) setData(json.data);
      return json.ok === true;
    },
    [],
  );

  const importRows = useCallback(
    async (rows: ImportRow[]) => {
      const json = await post("/api/import", { orgId: currentUser?.orgId ?? 1, rows });
      if (json.ok) setData(json.data);
      return {
        ok: json.ok === true,
        created: json.createdUnits as number | undefined,
        properties: json.properties as number | undefined,
      };
    },
    [currentUser],
  );

  const toggleGateway = useCallback(async (id: number, enabled: boolean) => {
    const json = await patch("/api/gateways", { id, enabled });
    if (json.ok) setData(json.data);
    return json.ok === true;
  }, []);

  const createProperty = useCallback(
    async (p: PropertyInput) => {
      const json = await post("/api/properties", { ...p, orgId: currentUser?.orgId ?? 1 });
      if (json.ok) setData(json.data);
      return json.ok === true;
    },
    [currentUser],
  );

  const updateProperty = useCallback(
    async (id: number, p: Partial<PropertyInput>) => {
      const json = await patch("/api/properties", { id, ...p });
      if (json.ok) setData(json.data);
      return json.ok === true;
    },
    [],
  );

  const deleteProperty = useCallback(async (id: number) => {
    const json = await del("/api/properties", { id });
    if (json.ok) setData(json.data);
    return json.ok === true;
  }, []);

  const signLease = useCallback(async (leaseId: number, party?: string) => {
    const json = await post("/api/leases/sign", { leaseId, party });
    if (json.ok) setData(json.data);
    return { ok: json.ok === true, error: json.error as string | undefined };
  }, []);

  const submitVerification = useCallback(async (userId: number) => {
    const json = await post("/api/verification", { userId });
    if (json.ok) setData(json.data);
    return { ok: json.ok === true, submitted: json.submitted as number | undefined };
  }, []);

  const setVerificationStatus = useCallback(
    async (id: number, status: "verified" | "pending") => {
      const json = await patch("/api/verification", { id, status });
      if (json.ok) setData(json.data);
      return json.ok === true;
    },
    [],
  );

  const signupTenant = useCallback(
    async (input: {
      username: string;
      name: string;
      email: string;
      phone: string;
      password: string;
      unitId: number;
      nationalIdFile?: string;
    }) => {
      const json = await post("/api/auth/signup", input);
      if (json.ok) setData(json.data);
      return {
        ok: json.ok === true,
        userId: json.userId as number | undefined,
        emailCode: json.emailCode as string | undefined,
        error: json.error as string | undefined,
      };
    },
    [],
  );

  const verifyEmail = useCallback(async (userId: number, code: string) => {
    const json = await post("/api/auth/verify-email", { userId, code });
    if (json.ok) setData(json.data);
    return json.ok === true;
  }, []);

  const submitTenantNationalId = useCallback(async (userId: number, fileName: string) => {
    const json = await post("/api/tenant/national-id", { userId, fileName });
    if (json.ok) setData(json.data);
    return json.ok === true;
  }, []);

  const value: AppContextValue = {
    data,
    loading,
    error,
    currentUser,
    currentOrg,
    login,
    logout,
    refresh,
    renewLeases,
    recordPayment,
    createWorkOrder,
    updateWorkOrder,
    importRows,
    toggleGateway,
    createProperty,
    updateProperty,
    deleteProperty,
    signLease,
    submitVerification,
    setVerificationStatus,
    signupTenant,
    verifyEmail,
    submitTenantNationalId,
    processSecurePayment,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export type { RenewalSpec, Payment, WorkOrder };
