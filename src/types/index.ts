// ============================================================================
// EstatePulse — Core domain types, enums, and interfaces
// ============================================================================

export type Currency = "XAF" | "USD" | "EUR";

export type UserRole = "landlord" | "tenant" | "vendor" | "superadmin";

export type OrgTier = "starter" | "pro" | "enterprise";
export type OrgStatus = "active" | "trial" | "suspended";

export interface Organization {
  id: number;
  name: string;
  slug: string;
  country: string;
  currency: Currency;
  tier: OrgTier;
  status: OrgStatus;
  createdAt: string;
}

export type KycStatus = "verified" | "pending" | "unverified";

export type VerificationDocType =
  | "NATIONAL_ID"
  | "PROPERTY_TITLE"
  | "TAX_CERT"
  | "BUSINESS_LICENSE"
  | "PROOF_OF_ADDRESS";

export interface VerificationDoc {
  id: number;
  orgId: number;
  userId: number;
  docType: VerificationDocType;
  status: KycStatus;
  fileName: string;
  submittedAt: string;
  verifiedAt: string | null;
}

export interface User {
  id: number;
  orgId: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarColor: string;
  vendorCategory?: VendorCategory;
  kycStatus: KycStatus;
  pin: string;
  username: string;
  emailVerified: boolean;
}

export type UnitLayout =
  | "1BDR"
  | "2BDR"
  | "3BDR"
  | "STUDIO"
  | "PENTHOUSE"
  | "OFFICE";
export type UnitStatus = "vacant" | "occupied" | "reserved" | "maintenance";

export interface Property {
  id: number;
  orgId: number;
  name: string;
  address: string;
  city: string;
  country: string;
  type: "residential" | "commercial" | "mixed";
  yearBuilt: number;
  imageUrl: string;
  price: number;
}

export interface Unit {
  id: number;
  propertyId: number;
  orgId: number;
  unitNumber: string;
  layout: UnitLayout;
  floor: number;
  sqm: number;
  monthlyRent: number;
  currency: Currency;
  status: UnitStatus;
  tenantId: number | null;
}

export type LeaseStatus = "active" | "expiring" | "expired" | "terminated";
export type SignatureStatus =
  | "PENDING_SIGNATURE"
  | "SIGNED"
  | "COUNTERSIGNED";
export type RenewalModel = "FREEZE" | "PLUS3" | "PLUS5" | "PLUS8" | "CUSTOM";

export interface Lease {
  id: number;
  orgId: number;
  propertyId: number;
  unitId: number;
  tenantId: number;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  currency: Currency;
  securityDeposit: number;
  status: LeaseStatus;
  signedStatus: SignatureStatus;
  renewalModel: RenewalModel;
}

export type PaymentMethod =
  | "MTN_MONEY"
  | "ORANGE_MONEY"
  | "CAMERPAY"
  | "CARD"
  | "BANK";
export type PaymentStatus = "completed" | "pending" | "failed" | "refunded";

export interface Payment {
  id: number;
  orgId: number;
  leaseId: number;
  tenantId: number;
  unitId: number;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  period: string;
  paidAt: string;
}

export type VendorCategory =
  | "ELECTRICIAN"
  | "PLUMBER"
  | "HVAC"
  | "GENERAL"
  | "CARPENTER"
  | "PAINTER";

export interface Vendor {
  id: number;
  orgId: number;
  name: string;
  email: string;
  phone: string;
  category: VendorCategory;
  rating: number;
  active: boolean;
}

export type WorkOrderStatus =
  | "REPORTED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "PENDING_REVIEW"
  | "RESOLVED";
export type WorkOrderPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface WorkOrder {
  id: number;
  orgId: number;
  propertyId: number;
  unitId: number;
  tenantId: number;
  vendorId: number | null;
  title: string;
  description: string;
  category: VendorCategory;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  estimatedCost: number;
  actualCost: number;
  currency: Currency;
  reportedAt: string;
  resolvedAt: string | null;
}

export type DocumentCategory =
  | "LEASE"
  | "RENEWAL"
  | "INSPECTION"
  | "VENDOR_CONTRACT"
  | "PAYMENT_RECEIPT"
  | "OTHER";

export interface EstateDocument {
  id: number;
  orgId: number;
  name: string;
  category: DocumentCategory;
  signedStatus: SignatureStatus;
  hash: string;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  orgId: number;
  actorName: string;
  action: string;
  entity: string;
  details: string;
  createdAt: string;
}

export interface PaymentGateway {
  id: number;
  orgId: number;
  provider:
    | "MTN_MONEY"
    | "ORANGE_MONEY"
    | "CAMERPAY"
    | "STRIPE"
    | "BANK";
  enabled: boolean;
  config: Record<string, string>;
}

export interface SettlementAccount {
  id: number;
  orgId: number;
  provider: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  currency: string;
  isDefault: boolean;
}

export type TransactionStatus =
  | "pending"
  | "processing"
  | "completed"
  | "validated"
  | "settled"
  | "failed";

export interface Transaction {
  id: number;
  orgId: number;
  tenantId: number;
  leaseId: number;
  unitId: number;
  reference: string;
  provider: string;
  amount: number;
  fee: number;
  currency: string;
  status: TransactionStatus;
  checksum: string;
  settlementAccountId: number | null;
  gatewayRef: string | null;
  period: string;
  initiatedAt: string;
  completedAt: string | null;
  validatedAt: string | null;
  settledAt: string | null;
}

export interface Subscription {
  orgId: number;
  tier: OrgTier;
  priceMonthly: number;
  currency: Currency;
  since: string;
}

export interface BootstrapData {
  organizations: Organization[];
  users: User[];
  properties: Property[];
  units: Unit[];
  leases: Lease[];
  payments: Payment[];
  vendors: Vendor[];
  workOrders: WorkOrder[];
  documents: EstateDocument[];
  auditLogs: AuditLog[];
  gateways: PaymentGateway[];
  subscriptions: Subscription[];
  verificationDocs: VerificationDoc[];
  settlementAccounts: SettlementAccount[];
  transactions: Transaction[];
}

// Currency helpers -----------------------------------------------------------

export const CURRENCY_SYMBOL: Record<Currency, string> = {
  XAF: "FCFA",
  USD: "$",
  EUR: "€",
};

export function formatMoney(amount: number, currency: Currency): string {
  const n = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  if (currency === "XAF") return `${n} FCFA`;
  if (currency === "USD") return `$${n}`;
  return `€${n}`;
}

export function formatCompact(amount: number, currency: Currency): string {
  if (currency === "USD") return `$${(amount / 1000).toFixed(0)}k`;
  if (currency === "EUR") return `€${(amount / 1000).toFixed(0)}k`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M F`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(0)}k F`;
  return `${amount} F`;
}

export const LAYOUT_LABELS: Record<UnitLayout, string> = {
  "1BDR": "1 Bedroom",
  "2BDR": "2 Bedroom",
  "3BDR": "3 Bedroom",
  STUDIO: "Studio",
  PENTHOUSE: "Penthouse",
  OFFICE: "Office",
};

export const STATUS_COLORS: Record<WorkOrderStatus, string> = {
  REPORTED: "bg-slate-100 text-slate-700 border-slate-300",
  ASSIGNED: "bg-blue-50 text-blue-700 border-blue-300",
  IN_PROGRESS: "bg-amber-50 text-amber-700 border-amber-300",
  PENDING_REVIEW: "bg-purple-50 text-purple-700 border-purple-300",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-300",
};
