import type {
  BootstrapData,
  Lease,
  LeaseStatus,
  Property,
  Unit,
  User,
  Vendor,
  WorkOrder,
  Currency,
} from "@/types";

export function daysUntil(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / 86_400_000);
}

export function computeLeaseStatus(endDate: string): LeaseStatus {
  const days = daysUntil(endDate);
  if (days < 0) return "expired";
  if (days <= 60) return "expiring";
  return "active";
}

export function getProperty(data: BootstrapData, id: number): Property | undefined {
  return data.properties.find((p) => p.id === id);
}
export function getUnit(data: BootstrapData, id: number): Unit | undefined {
  return data.units.find((u) => u.id === id);
}
export function getTenant(data: BootstrapData, id: number): User | undefined {
  return data.users.find((u) => u.id === id);
}
export function getVendor(data: BootstrapData, id: number): Vendor | undefined {
  return data.vendors.find((v) => v.id === id);
}

export function unitLabel(data: BootstrapData, unitId: number): string {
  const unit = getUnit(data, unitId);
  if (!unit) return `Unit #${unitId}`;
  const prop = getProperty(data, unit.propertyId);
  return `${prop?.name ?? "Property"} · ${unit.unitNumber}`;
}

export interface FinanceMetrics {
  grossRentPotential: number;
  collected: number;
  outstanding: number;
  occupancyRate: number;
  collectionRate: number;
  vacancyLoss: number;
  vacantUnits: number;
  totalUnits: number;
  occupiedUnits: number;
  expiringCount: number;
  activeLeases: number;
  openWorkOrders: number;
  monthlyCashflow: Array<{ month: string; collected: number; expected: number }>;
  methodBreakdown: Array<{ method: string; value: number }>;
}

export function computeFinance(
  data: BootstrapData,
  orgId: number,
  currency: Currency,
): FinanceMetrics {
  const orgUnits = data.units.filter((u) => u.orgId === orgId);
  const orgLeases = data.leases.filter((l) => l.orgId === orgId);
  const orgPayments = data.payments.filter((p) => p.orgId === orgId);
  const orgWorkOrders = data.workOrders.filter((w) => w.orgId === orgId);

  const totalUnits = orgUnits.length;
  const occupiedUnits = orgUnits.filter((u) => u.status === "occupied").length;
  const vacantUnits = orgUnits.filter((u) => u.status === "vacant").length;
  const occupancyRate = totalUnits ? (occupiedUnits / totalUnits) * 100 : 0;

  const grossRentPotential = orgUnits.reduce((s, u) => s + u.monthlyRent, 0);
  // Rent lost on vacant units each month
  const vacancyLoss = orgUnits
    .filter((u) => u.status === "vacant")
    .reduce((s, u) => s + u.monthlyRent, 0);

  const now = new Date();
  const collected = orgPayments
    .filter((p) => p.status === "completed")
    .filter((p) => {
      const d = new Date(p.paidAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((s, p) => s + p.amount, 0);

  const outstanding = Math.max(0, grossRentPotential - collected);
  const collectionRate = grossRentPotential > 0 ? (collected / grossRentPotential) * 100 : 0;

  const expiringCount = orgLeases.filter((l) => computeLeaseStatus(l.endDate) === "expiring").length;
  const activeLeases = orgLeases.filter((l) => computeLeaseStatus(l.endDate) !== "expired").length;
  const openWorkOrders = orgWorkOrders.filter((w) => w.status !== "RESOLVED").length;

  // 6-month cashflow
  const months: Array<{ key: string; label: string; collected: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      key,
      label: d.toLocaleDateString("en-GB", { month: "short" }),
      collected: 0,
    });
  }
  orgPayments.forEach((p) => {
    if (p.status !== "completed") return;
    const m = months.find((x) => x.key === p.period);
    if (m) m.collected += p.amount;
  });
  const monthlyCashflow = months.map((m) => ({
    month: m.label,
    collected: m.collected,
    expected: Math.round(grossRentPotential * (occupancyRate / 100)),
  }));

  const methodMap = new Map<string, number>();
  orgPayments
    .filter((p) => p.status === "completed")
    .forEach((p) => methodMap.set(p.method, (methodMap.get(p.method) ?? 0) + p.amount));
  const methodBreakdown = Array.from(methodMap.entries()).map(([method, value]) => ({
    method,
    value,
  }));

  return {
    grossRentPotential,
    collected,
    outstanding,
    occupancyRate,
    collectionRate,
    vacancyLoss,
    vacantUnits,
    totalUnits,
    occupiedUnits,
    expiringCount,
    activeLeases,
    openWorkOrders,
    monthlyCashflow,
    methodBreakdown,
  };
}

export function leaseDaysLeft(lease: Lease): number {
  return daysUntil(lease.endDate);
}

export const WO_PIPELINE: WorkOrder["status"][] = [
  "REPORTED",
  "ASSIGNED",
  "IN_PROGRESS",
  "PENDING_REVIEW",
  "RESOLVED",
];
