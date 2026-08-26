import {
  CalendarClock,
  FileSignature,
  Wrench,
  Wallet,
  ShieldCheck,
  Bell,
  type LucideIcon,
} from "lucide-react";
import type { BootstrapData } from "@/types";
import { daysUntil, computeLeaseStatus, unitLabel } from "@/lib/selectors";

export interface Notification {
  id: string;
  type: "renewal" | "payment" | "maintenance" | "signature" | "kyc" | "system";
  title: string;
  description: string;
  time: string;
}

export function buildNotifications(data: BootstrapData, orgId: number): Notification[] {
  const notes: Notification[] = [];
  const now = new Date();

  // Expiring leases
  data.leases
    .filter((l) => l.orgId === orgId)
    .forEach((l) => {
      const status = computeLeaseStatus(l.endDate);
      if (status === "expiring") {
        const days = daysUntil(l.endDate);
        const unit = unitLabel(data, l.unitId);
        notes.push({
          id: `renewal-${l.id}`,
          type: "renewal",
          title: `Lease expiring in ${days} days`,
          description: `${unit} — renewal recommendation ready`,
          time: `Due ${new Date(l.endDate).toLocaleDateString("en-GB")}`,
        });
      }
    });

  // Pending signatures
  data.leases
    .filter((l) => l.orgId === orgId && l.signedStatus === "PENDING_SIGNATURE")
    .forEach((l) => {
      notes.push({
        id: `sig-${l.id}`,
        type: "signature",
        title: "Document awaiting signature",
        description: `${unitLabel(data, l.unitId)} — renewal pending e-signature`,
        time: "Action required",
      });
    });

  // Open work orders (recent)
  data.workOrders
    .filter((w) => w.orgId === orgId && w.status !== "RESOLVED")
    .slice(0, 4)
    .forEach((w) => {
      notes.push({
        id: `wo-${w.id}`,
        type: "maintenance",
        title: `Work order: ${w.title}`,
        description: `${unitLabel(data, w.unitId)} — ${w.status.replace("_", " ").toLowerCase()}`,
        time: new Date(w.reportedAt).toLocaleDateString("en-GB"),
      });
    });

  // Recent payments
  data.payments
    .filter((p) => p.orgId === orgId && p.status === "completed")
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
    .slice(0, 3)
    .forEach((p) => {
      const tenant = data.users.find((u) => u.id === p.tenantId);
      notes.push({
        id: `pay-${p.id}`,
        type: "payment",
        title: `Payment received — ${p.amount.toLocaleString()} ${p.currency}`,
        description: `${tenant?.name ?? "Tenant"} via ${p.method.replace("_", " ")}`,
        time: new Date(p.paidAt).toLocaleDateString("en-GB"),
      });
    });

  // Pending KYC
  data.verificationDocs
    .filter((v) => v.orgId === orgId && v.status === "pending")
    .forEach((v) => {
      const user = data.users.find((u) => u.id === v.userId);
      notes.push({
        id: `kyc-${v.id}`,
        type: "kyc",
        title: "KYC document pending review",
        description: `${user?.name ?? "User"} — ${v.docType.replace(/_/g, " ").toLowerCase()}`,
        time: "Awaiting approval",
      });
    });

  // Sort by recency heuristic (renewals & signatures first, then maintenance, payments)
  const priority: Record<Notification["type"], number> = {
    renewal: 0,
    signature: 0,
    maintenance: 1,
    payment: 2,
    kyc: 3,
    system: 4,
  };
  notes.sort((a, b) => priority[a.type] - priority[b.type]);

  void now;
  return notes.slice(0, 15);
}

export const NOTIFICATION_ICONS: Record<Notification["type"], LucideIcon> = {
  renewal: CalendarClock,
  signature: FileSignature,
  maintenance: Wrench,
  payment: Wallet,
  kyc: ShieldCheck,
  system: Bell,
};

export const NOTIFICATION_COLORS: Record<Notification["type"], string> = {
  renewal: "bg-amber-100 text-amber-600",
  signature: "bg-purple-100 text-purple-600",
  maintenance: "bg-sky-100 text-sky-600",
  payment: "bg-emerald-100 text-emerald-600",
  kyc: "bg-teal-100 text-teal-600",
  system: "bg-slate-100 text-slate-600",
};
