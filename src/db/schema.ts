import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  timestamp,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  country: text("country").notNull(),
  currency: text("currency").notNull(),
  tier: text("tier").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  role: text("role").notNull(),
  avatarColor: text("avatar_color").notNull(),
  vendorCategory: text("vendor_category"),
  kycStatus: text("kyc_status").notNull().default("unverified"),
  pin: text("pin").notNull().default("1234"),
  username: text("username").notNull().default(""),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailCode: text("email_code"),
});

export const verificationDocs = pgTable("verification_docs", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  userId: integer("user_id").notNull(),
  docType: text("doc_type").notNull(),
  status: text("status").notNull(),
  fileName: text("file_name").notNull(),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
  verifiedAt: timestamp("verified_at"),
});

export const properties = pgTable("properties", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  type: text("type").notNull(),
  yearBuilt: integer("year_built").notNull(),
  imageUrl: text("image_url").notNull(),
  price: numeric("price").notNull().default("0"),
});

export const units = pgTable("units", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull(),
  orgId: integer("org_id").notNull(),
  unitNumber: text("unit_number").notNull(),
  layout: text("layout").notNull(),
  floor: integer("floor").notNull(),
  sqm: numeric("sqm").notNull(),
  monthlyRent: numeric("monthly_rent").notNull(),
  currency: text("currency").notNull(),
  status: text("status").notNull(),
  tenantId: integer("tenant_id"),
});

export const leases = pgTable("leases", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  propertyId: integer("property_id").notNull(),
  unitId: integer("unit_id").notNull(),
  tenantId: integer("tenant_id").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  monthlyRent: numeric("monthly_rent").notNull(),
  currency: text("currency").notNull(),
  securityDeposit: numeric("security_deposit").notNull(),
  status: text("status").notNull(),
  signedStatus: text("signed_status").notNull(),
  renewalModel: text("renewal_model").notNull(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  leaseId: integer("lease_id").notNull(),
  tenantId: integer("tenant_id").notNull(),
  unitId: integer("unit_id").notNull(),
  amount: numeric("amount").notNull(),
  currency: text("currency").notNull(),
  method: text("method").notNull(),
  status: text("status").notNull(),
  reference: text("reference").notNull(),
  period: text("period").notNull(),
  paidAt: timestamp("paid_at").notNull(),
});

export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  category: text("category").notNull(),
  rating: numeric("rating").notNull(),
  active: boolean("active").notNull(),
});

export const workOrders = pgTable("work_orders", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  propertyId: integer("property_id").notNull(),
  unitId: integer("unit_id").notNull(),
  tenantId: integer("tenant_id").notNull(),
  vendorId: integer("vendor_id"),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  priority: text("priority").notNull(),
  status: text("status").notNull(),
  estimatedCost: numeric("estimated_cost").notNull(),
  actualCost: numeric("actual_cost").notNull(),
  currency: text("currency").notNull(),
  reportedAt: timestamp("reported_at").notNull(),
  resolvedAt: timestamp("resolved_at"),
});

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  signedStatus: text("signed_status").notNull(),
  hash: text("hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  actorName: text("actor_name").notNull(),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  details: text("details").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentGateways = pgTable("payment_gateways", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  provider: text("provider").notNull(),
  enabled: boolean("enabled").notNull(),
  config: jsonb("config").notNull(),
});

// Settlement accounts — where collected funds ultimately land.
export const settlementAccounts = pgTable("settlement_accounts", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  provider: text("provider").notNull(),
  accountName: text("account_name").notNull(),
  accountNumber: text("account_number").notNull(),
  bankName: text("bank_name").notNull(),
  currency: text("currency").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
});

// Secure payment transactions with full lifecycle & auto-validation.
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  tenantId: integer("tenant_id").notNull(),
  leaseId: integer("lease_id").notNull(),
  unitId: integer("unit_id").notNull(),
  reference: text("reference").notNull(),
  provider: text("provider").notNull(),
  amount: numeric("amount").notNull(),
  fee: numeric("fee").notNull(),
  currency: text("currency").notNull(),
  status: text("status").notNull(), // pending | processing | completed | validated | settled | failed
  checksum: text("checksum").notNull(),
  settlementAccountId: integer("settlement_account_id"),
  gatewayRef: text("gateway_ref"),
  period: text("period").notNull(),
  initiatedAt: timestamp("initiated_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  validatedAt: timestamp("validated_at"),
  settledAt: timestamp("settled_at"),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  tier: text("tier").notNull(),
  priceMonthly: numeric("price_monthly").notNull(),
  currency: text("currency").notNull(),
  since: timestamp("since").notNull(),
});
