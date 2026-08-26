import "dotenv/config";
import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import {
  organizations,
  users,
  properties,
  units,
  leases,
  payments,
  vendors,
  workOrders,
  documents,
  auditLogs,
  paymentGateways,
  subscriptions,
  verificationDocs,
  settlementAccounts,
} from "./schema";

// Date helpers relative to "now" so the 60-day renewal engine always has data.
const now = new Date();
function d(days: number): Date {
  const t = new Date(now);
  t.setDate(t.getDate() + days);
  return t;
}
function iso(days: number): string {
  return d(days).toISOString();
}
function monthPeriod(offsetMonths: number): string {
  const t = new Date(now);
  t.setMonth(t.getMonth() + offsetMonths);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
}

export async function seedIfEmpty(): Promise<boolean> {
  const existing = await db.select({ n: sql<number>`count(*)` }).from(organizations);
  const count = Number(existing[0]?.n ?? 0);
  if (count > 0) return false;

  await db.insert(organizations).values([
    {
      name: "Douala Coastal Holdings",
      slug: "douala-coastal",
      country: "Cameroon",
      currency: "XAF",
      tier: "enterprise",
      status: "active",
    },
    {
      name: "Lagos Skyline Group",
      slug: "lagos-skyline",
      country: "Nigeria",
      currency: "USD",
      tier: "pro",
      status: "active",
    },
    {
      name: "Kigali Hillside Estates",
      slug: "kigali-hillside",
      country: "Rwanda",
      currency: "EUR",
      tier: "starter",
      status: "trial",
    },
  ]);

  await db.insert(users).values([
    // Org 1 — staff & asset managers
    { orgId: 1, name: "Amina Ngo Bassa", email: "amina@coastal.cm", phone: "+237 6 90 11 22 33", role: "landlord", avatarColor: "#0ea5e9" },
    { orgId: 1, name: "Jean-Paul Mbarga", email: "jp@coastal.cm", phone: "+237 6 77 44 55 66", role: "landlord", avatarColor: "#8b5cf6" },
    // Org 1 — tenants
    { orgId: 1, name: "Clarisse Fotso", email: "clarisse.fotso@gmail.com", phone: "+237 6 55 12 34 56", role: "tenant", avatarColor: "#f59e0b" },
    { orgId: 1, name: "Samuel Eto'o Ndip", email: "samuel.ndip@gmail.com", phone: "+237 6 70 23 45 67", role: "tenant", avatarColor: "#10b981" },
    { orgId: 1, name: "Mireille Tchoupo", email: "mireille.t@gmail.com", phone: "+237 6 51 34 56 78", role: "tenant", avatarColor: "#ef4444" },
    { orgId: 1, name: "Boris Kamdem", email: "boris.k@gmail.com", phone: "+237 6 99 45 67 89", role: "tenant", avatarColor: "#3b82f6" },
    { orgId: 1, name: "Nadine Essomba", email: "nadine.e@gmail.com", phone: "+237 6 52 56 78 90", role: "tenant", avatarColor: "#ec4899" },
    { orgId: 1, name: "Franck Owona", email: "franck.o@gmail.com", phone: "+237 6 77 67 89 01", role: "tenant", avatarColor: "#14b8a6" },
    { orgId: 1, name: "Yvette Mbong", email: "yvette.m@gmail.com", phone: "+237 6 53 78 90 12", role: "tenant", avatarColor: "#f97316" },
    { orgId: 1, name: "Alain Bekono", email: "alain.b@gmail.com", phone: "+237 6 78 89 01 23", role: "tenant", avatarColor: "#6366f1" },
    { orgId: 1, name: "Christelle Nana", email: "christelle.n@gmail.com", phone: "+237 6 54 90 12 34", role: "tenant", avatarColor: "#d946ef" },
    // Org 1 — vendors
    { orgId: 1, name: "ElectroPro Services", email: "jobs@electropro.cm", phone: "+237 6 91 11 22 33", role: "vendor", avatarColor: "#eab308", vendorCategory: "ELECTRICIAN" },
    { orgId: 1, name: "AquaFix Plumbing", email: "hello@aquafix.cm", phone: "+237 6 92 22 33 44", role: "vendor", avatarColor: "#06b6d4", vendorCategory: "PLUMBER" },
    { orgId: 1, name: "CoolBreeze HVAC", email: "info@coolbreeze.cm", phone: "+237 6 93 33 44 55", role: "vendor", avatarColor: "#22c55e", vendorCategory: "HVAC" },
    { orgId: 1, name: "BuildRight Contractors", email: "ops@buildright.cm", phone: "+237 6 94 44 55 66", role: "vendor", avatarColor: "#a855f7", vendorCategory: "GENERAL" },
    { orgId: 1, name: "TimberCraft Joinery", email: "sales@timbercraft.cm", phone: "+237 6 95 55 66 77", role: "vendor", avatarColor: "#f43f5e", vendorCategory: "CARPENTER" },
    { orgId: 1, name: "FreshCoat Painters", email: "team@freshcoat.cm", phone: "+237 6 96 66 77 88", role: "vendor", avatarColor: "#64748b", vendorCategory: "PAINTER" },
    // Super admin (platform-wide)
    { orgId: 1, name: "Platform Root Admin", email: "root@estatepulse.io", phone: "+237 6 00 00 00 00", role: "superadmin", avatarColor: "#111827" },
    // Org 2 minimal
    { orgId: 2, name: "Chinedu Okafor", email: "chinedu@lagosskyline.ng", phone: "+234 803 123 4567", role: "landlord", avatarColor: "#0ea5e9" },
    { orgId: 2, name: "Adaeze Obi", email: "adaeze.o@gmail.com", phone: "+234 809 987 6543", role: "tenant", avatarColor: "#f59e0b" },
    // Org 3 minimal
    { orgId: 3, name: "Jean Bosco Niyonzima", email: "jb@hillside.rw", phone: "+250 788 123 456", role: "landlord", avatarColor: "#0ea5e9" },
    { orgId: 3, name: "Grace Uwase", email: "grace.u@gmail.com", phone: "+250 722 987 654", role: "tenant", avatarColor: "#f59e0b" },
  ]);

  await db.insert(properties).values([
    { orgId: 1, name: "Residence Bonanjo", address: "12 Rue Joffre, Bonanjo", city: "Douala", country: "Cameroon", type: "residential", yearBuilt: 2018, imageUrl: "/images/bonanjo.jpg", price: "2295000" },
    { orgId: 1, name: "Les Palmiers Residence", address: "Avenue de l'Indépendance", city: "Douala", country: "Cameroon", type: "residential", yearBuilt: 2021, imageUrl: "/images/palmiers.jpg", price: "1780000" },
    { orgId: 1, name: "Akwa Business Center", address: "Boulevard de la Liberté, Akwa", city: "Douala", country: "Cameroon", type: "commercial", yearBuilt: 2015, imageUrl: "/images/akwa.jpg", price: "2170000" },
    { orgId: 1, name: "Mont Fébé Villas", address: "Mont Fébé, Quartier Omnisports", city: "Yaoundé", country: "Cameroon", type: "residential", yearBuilt: 2019, imageUrl: "/images/montfebe.jpg", price: "2920000" },
    { orgId: 2, name: "Victoria Island Towers", address: "5 Adeola Odeku St, VI", city: "Lagos", country: "Nigeria", type: "residential", yearBuilt: 2020, imageUrl: "/images/bonanjo.jpg", price: "15000" },
    { orgId: 3, name: "Kigali Garden Suites", address: "KG 11 Ave, Kacyiru", city: "Kigali", country: "Rwanda", type: "residential", yearBuilt: 2022, imageUrl: "/images/palmiers.jpg", price: "6800" },
  ]);

  // Units for org 1 — 18 units
  const unitSeed = [
    // property 1 (Bonanjo)
    { propertyId: 1, unitNumber: "B-101", layout: "1BDR", floor: 1, sqm: 55, rent: 250000 },
    { propertyId: 1, unitNumber: "B-102", layout: "2BDR", floor: 1, sqm: 80, rent: 380000 },
    { propertyId: 1, unitNumber: "B-201", layout: "2BDR", floor: 2, sqm: 82, rent: 395000 },
    { propertyId: 1, unitNumber: "B-301", layout: "3BDR", floor: 3, sqm: 120, rent: 520000 },
    { propertyId: 1, unitNumber: "B-302", layout: "PENTHOUSE", floor: 3, sqm: 160, rent: 750000 },
    // property 2 (Palmiers)
    { propertyId: 2, unitNumber: "P-101", layout: "STUDIO", floor: 1, sqm: 38, rent: 160000 },
    { propertyId: 2, unitNumber: "P-102", layout: "1BDR", floor: 1, sqm: 58, rent: 270000 },
    { propertyId: 2, unitNumber: "P-201", layout: "2BDR", floor: 2, sqm: 84, rent: 400000 },
    { propertyId: 2, unitNumber: "P-202", layout: "2BDR", floor: 2, sqm: 86, rent: 410000 },
    { propertyId: 2, unitNumber: "P-301", layout: "3BDR", floor: 3, sqm: 125, rent: 540000 },
    // property 3 (Akwa offices)
    { propertyId: 3, unitNumber: "A-201", layout: "OFFICE", floor: 2, sqm: 90, rent: 600000 },
    { propertyId: 3, unitNumber: "A-301", layout: "OFFICE", floor: 3, sqm: 110, rent: 720000 },
    { propertyId: 3, unitNumber: "A-401", layout: "OFFICE", floor: 4, sqm: 130, rent: 850000 },
    // property 4 (Mont Fébé)
    { propertyId: 4, unitNumber: "M-01", layout: "3BDR", floor: 1, sqm: 140, rent: 580000 },
    { propertyId: 4, unitNumber: "M-02", layout: "3BDR", floor: 1, sqm: 145, rent: 590000 },
    { propertyId: 4, unitNumber: "M-03", layout: "PENTHOUSE", floor: 2, sqm: 200, rent: 900000 },
    { propertyId: 4, unitNumber: "M-04", layout: "2BDR", floor: 2, sqm: 95, rent: 420000 },
    { propertyId: 4, unitNumber: "M-05", layout: "2BDR", floor: 2, sqm: 98, rent: 430000 },
  ];

  const tenantIds = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const unitRows = unitSeed.map((u, i) => {
    const tenantIdx = i % tenantIds.length;
    const occupied = i < 14; // 4 vacant units
    return {
      propertyId: u.propertyId,
      orgId: 1,
      unitNumber: u.unitNumber,
      layout: u.layout,
      floor: u.floor,
      sqm: String(u.sqm),
      monthlyRent: String(u.rent),
      currency: "XAF",
      status: occupied ? "occupied" : "vacant",
      tenantId: occupied ? tenantIds[tenantIdx] : null,
    };
  });
  const insertedUnits = await db.insert(units).values(unitRows).returning();

  // Leases for occupied units (14), with varied end dates.
  const leaseEnds = [25, 40, 55, 75, 120, 200, 320, -10, 30, 48, 90, 150, 260, 15];
  const leaseRows = insertedUnits
    .filter((u) => u.tenantId !== null)
    .map((u, i) => {
      const endDays = leaseEnds[i % leaseEnds.length];
      const rent = Number(u.monthlyRent);
      return {
        orgId: 1,
        propertyId: u.propertyId,
        unitId: u.id,
        tenantId: u.tenantId as number,
        startDate: d(endDays - 365),
        endDate: d(endDays),
        monthlyRent: String(rent),
        currency: "XAF",
        securityDeposit: String(rent * 2),
        status: endDays < 0 ? "expired" : endDays <= 60 ? "expiring" : "active",
        signedStatus: endDays <= 60 ? "PENDING_SIGNATURE" : "SIGNED",
        renewalModel: "FREEZE",
      };
    });
  const insertedLeases = await db.insert(leases).values(leaseRows).returning();

  // Payments — generate history across ~8 months per lease.
  const methods = ["MTN_MONEY", "ORANGE_MONEY", "CAMERPAY", "CARD", "BANK"];
  const paymentRows: (typeof payments.$inferInsert)[] = [];
  let refCounter = 100000;
  insertedLeases.forEach((l) => {
    const monthsBack = 7 + Math.floor(Math.random() * 2);
    for (let m = monthsBack; m >= 1; m--) {
      const rent = Number(l.monthlyRent);
      paymentRows.push({
        orgId: 1,
        leaseId: l.id,
        tenantId: l.tenantId,
        unitId: l.unitId,
        amount: String(rent),
        currency: "XAF",
        method: methods[Math.floor(Math.random() * methods.length)],
        status: "completed",
        reference: `EP-${refCounter++}`,
        period: monthPeriod(-m),
        paidAt: d(-m * 30 + Math.floor(Math.random() * 5)),
      });
    }
  });
  await db.insert(payments).values(paymentRows);

  // Vendors (separate table) — reuse user ids for vendor mapping.
  const vendorRows = [
    { orgId: 1, name: "ElectroPro Services", email: "jobs@electropro.cm", phone: "+237 6 91 11 22 33", category: "ELECTRICIAN", rating: "4.8", active: true },
    { orgId: 1, name: "AquaFix Plumbing", email: "hello@aquafix.cm", phone: "+237 6 92 22 33 44", category: "PLUMBER", rating: "4.6", active: true },
    { orgId: 1, name: "CoolBreeze HVAC", email: "info@coolbreeze.cm", phone: "+237 6 93 33 44 55", category: "HVAC", rating: "4.9", active: true },
    { orgId: 1, name: "BuildRight Contractors", email: "ops@buildright.cm", phone: "+237 6 94 44 55 66", category: "GENERAL", rating: "4.4", active: true },
    { orgId: 1, name: "TimberCraft Joinery", email: "sales@timbercraft.cm", phone: "+237 6 95 55 66 77", category: "CARPENTER", rating: "4.7", active: true },
    { orgId: 1, name: "FreshCoat Painters", email: "team@freshcoat.cm", phone: "+237 6 96 66 77 88", category: "PAINTER", rating: "4.5", active: true },
  ];
  const insertedVendors = await db.insert(vendors).values(vendorRows).returning();
  const vendorIds = insertedVendors.map((v) => v.id);

  // Work orders
  const woStatuses = ["RESOLVED", "RESOLVED", "IN_PROGRESS", "PENDING_REVIEW", "ASSIGNED", "REPORTED", "RESOLVED", "IN_PROGRESS", "ASSIGNED", "REPORTED"];
  const woTitles = [
    "Electrical short in kitchen outlet",
    "Leaking bathroom faucet",
    "AC not cooling properly",
    "Broken window lock",
    "Water heater replacement",
    "Roof leak after heavy rain",
    "Clogged drainage system",
    "Door hinge repair",
    "Wall crack inspection",
    "Elevator maintenance",
  ];
  const occupied = insertedUnits.filter((u) => u.tenantId !== null);
  const woRows = woTitles.map((title, i) => {
    const u = occupied[i % occupied.length];
    const cat = ["ELECTRICIAN", "PLUMBER", "HVAC", "GENERAL", "PLUMBER", "GENERAL", "PLUMBER", "CARPENTER", "GENERAL", "GENERAL"][i];
    const est = [45000, 25000, 80000, 18000, 120000, 95000, 60000, 15000, 50000, 200000][i];
    const status = woStatuses[i];
    return {
      orgId: 1,
      propertyId: u.propertyId,
      unitId: u.id,
      tenantId: u.tenantId as number,
      vendorId: status === "REPORTED" ? null : vendorIds[i % vendorIds.length],
      title,
      description: `Tenant-reported issue requiring ${cat.toLowerCase()} attention.`,
      category: cat,
      priority: i % 3 === 0 ? "URGENT" : i % 2 === 0 ? "HIGH" : "MEDIUM",
      status,
      estimatedCost: String(est),
      actualCost: status === "RESOLVED" ? String(Math.round(est * (0.9 + Math.random() * 0.3))) : "0",
      currency: "XAF",
      reportedAt: d(-(i * 6 + 3)),
      resolvedAt: status === "RESOLVED" ? d(-(i * 6)) : null,
    };
  });
  await db.insert(workOrders).values(woRows);

  // Documents
  await db.insert(documents).values([
    { orgId: 1, name: "Lease Agreement — B-102 Clarisse Fotso", category: "LEASE", signedStatus: "COUNTERSIGNED", hash: "0x8f2a…b1c3", createdAt: d(-340) },
    { orgId: 1, name: "Lease Agreement — P-201 Mireille Tchoupo", category: "LEASE", signedStatus: "COUNTERSIGNED", hash: "0x1c9d…e4a7", createdAt: d(-290) },
    { orgId: 1, name: "Lease Agreement — B-301 Boris Kamdem", category: "LEASE", signedStatus: "SIGNED", hash: "0x5b71…d9e0", createdAt: d(-260) },
    { orgId: 1, name: "Renewal Extension — A-201 Franck Owona", category: "RENEWAL", signedStatus: "SIGNED", hash: "0xa3f0…22bb", createdAt: d(-120) },
    { orgId: 1, name: "Renewal Proposal — M-03 Yvette Mbong", category: "RENEWAL", signedStatus: "PENDING_SIGNATURE", hash: "0x77c2…4f18", createdAt: d(-8) },
    { orgId: 1, name: "Inspection Report — P-202 (Q3)", category: "INSPECTION", signedStatus: "SIGNED", hash: "0x9e04…81d2", createdAt: d(-70) },
    { orgId: 1, name: "Vendor Contract — CoolBreeze HVAC", category: "VENDOR_CONTRACT", signedStatus: "COUNTERSIGNED", hash: "0x4d88…07aa", createdAt: d(-200) },
    { orgId: 1, name: "Vendor Contract — AquaFix Plumbing", category: "VENDOR_CONTRACT", signedStatus: "SIGNED", hash: "0x2be6…c9f1", createdAt: d(-180) },
  ]);

  // Audit logs
  await db.insert(auditLogs).values([
    { orgId: 1, actorName: "Amina Ngo Bassa", action: "Renewed lease", entity: "Lease #A-201", details: "Applied +5% inflation adjustment", createdAt: d(-3) },
    { orgId: 1, actorName: "Clarisse Fotso", action: "Paid rent", entity: "Unit B-102", details: "MTN Mobile Money · 380,000 FCFA", createdAt: d(-5) },
    { orgId: 1, actorName: "Jean-Paul Mbarga", action: "Assigned vendor", entity: "Work order #WO-4", details: "CoolBreeze HVAC", createdAt: d(-7) },
    { orgId: 1, actorName: "Samuel Eto'o Ndip", action: "Submitted work order", entity: "Unit B-101", details: "Electrical short", createdAt: d(-9) },
    { orgId: 1, actorName: "Amina Ngo Bassa", action: "Imported units", entity: "Properties", details: "18 units via CSV", createdAt: d(-12) },
    { orgId: 1, actorName: "AquaFix Plumbing", action: "Completed work order", entity: "Unit P-102", details: "Faucet replaced", createdAt: d(-14) },
  ]);

  // Gateways
  await db.insert(paymentGateways).values([
    { orgId: 1, provider: "MTN_MONEY", enabled: true, config: { apiKey: "•••• •••• 7781", currency: "XAF", fee: "1.5%" } },
    { orgId: 1, provider: "ORANGE_MONEY", enabled: true, config: { apiKey: "•••• •••• 3302", currency: "XAF", fee: "1.5%" } },
    { orgId: 1, provider: "CAMERPAY", enabled: true, config: { merchantId: "CP-88921", currency: "XAF", fee: "1.0%" } },
    { orgId: 1, provider: "STRIPE", enabled: true, config: { publishableKey: "pk_live_••••", currency: "USD", fee: "2.9%" } },
    { orgId: 1, provider: "BANK", enabled: true, config: { iban: "CM21 10001 0000 ••••", account: "Douala Coastal Holdings" } },
  ]);

  // Settlement accounts — where collected funds ultimately land.
  await db.insert(settlementAccounts).values([
    { orgId: 1, provider: "MTN_MONEY", accountName: "Douala Coastal — MoMo", accountNumber: "671234567", bankName: "MTN MoMo", currency: "XAF", isDefault: true },
    { orgId: 1, provider: "ORANGE_MONEY", accountName: "Douala Coastal — OM", accountNumber: "690987654", bankName: "Orange Money", currency: "XAF", isDefault: true },
    { orgId: 1, provider: "CAMERPAY", accountName: "Douala Coastal — CamerPay", accountNumber: "CP-88921", bankName: "CamerPay", currency: "XAF", isDefault: true },
    { orgId: 1, provider: "STRIPE", accountName: "Douala Coastal Holdings USD", accountNumber: "acct_1NgKx", bankName: "Stripe", currency: "USD", isDefault: true },
    { orgId: 1, provider: "BANK", accountName: "Douala Coastal Holdings", accountNumber: "CM21 10001 0000 8899", bankName: "Afriland First Bank", currency: "XAF", isDefault: true },
  ]);

  // Subscriptions
  await db.insert(subscriptions).values([
    { orgId: 1, tier: "enterprise", priceMonthly: "495", currency: "USD", since: d(-540) },
    { orgId: 2, tier: "pro", priceMonthly: "199", currency: "USD", since: d(-300) },
    { orgId: 3, tier: "starter", priceMonthly: "49", currency: "USD", since: d(-30) },
  ]);

  // Email verification + usernames for all seeded accounts (demo-ready)
  await db.update(users).set({ emailVerified: true }).where(sql`true`);
  const allUsers = await db.select().from(users);
  for (const u of allUsers) {
    const username =
      u.username ||
      u.name.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "");
    await db.update(users).set({ username }).where(eq(users.id, u.id));
  }

  // KYC statuses & PINs for staff/verified users
  await db.update(users).set({ kycStatus: "verified", pin: "1234" }).where(eq(users.id, 1)); // Amina
  await db.update(users).set({ kycStatus: "pending", pin: "1234" }).where(eq(users.id, 2)); // Jean-Paul
  await db.update(users).set({ kycStatus: "verified", pin: "1234" }).where(eq(users.id, 20)); // Root admin
  for (const vid of [13, 14, 15, 16, 17, 18]) {
    await db.update(users).set({ kycStatus: "verified", pin: "1234" }).where(eq(users.id, vid));
  }

  // Verification documents (landlord security / KYC)
  await db.insert(verificationDocs).values([
    { orgId: 1, userId: 1, docType: "NATIONAL_ID", status: "verified", fileName: "cni-amina-ngo-bassa.pdf", submittedAt: d(-400), verifiedAt: d(-398) },
    { orgId: 1, userId: 1, docType: "PROPERTY_TITLE", status: "verified", fileName: "titre-foncier-bonanjo.pdf", submittedAt: d(-400), verifiedAt: d(-395) },
    { orgId: 1, userId: 1, docType: "TAX_CERT", status: "verified", fileName: "niu-douala-coastal.pdf", submittedAt: d(-400), verifiedAt: d(-392) },
    { orgId: 1, userId: 1, docType: "BUSINESS_LICENSE", status: "verified", fileName: "registre-commerce.pdf", submittedAt: d(-400), verifiedAt: d(-390) },
    { orgId: 1, userId: 2, docType: "NATIONAL_ID", status: "pending", fileName: "cni-jean-paul-mbarga.pdf", submittedAt: d(-6), verifiedAt: null },
    { orgId: 1, userId: 2, docType: "PROPERTY_TITLE", status: "pending", fileName: "titre-palmiers.pdf", submittedAt: d(-5), verifiedAt: null },
    { orgId: 1, userId: 2, docType: "PROOF_OF_ADDRESS", status: "pending", fileName: "facture-adresse.pdf", submittedAt: d(-5), verifiedAt: null },
  ]);

  return true;
}

// Allow running directly: npx tsx src/db/seed.ts
if (import.meta.url === `file://${process.argv[1]}`) {
  seedIfEmpty()
    .then((seeded) => {
      console.log(seeded ? "✅ Database seeded." : "ℹ️ Database already has data — skipped.");
      process.exit(0);
    })
    .catch((e) => {
      console.error("Seed failed:", e);
      process.exit(1);
    });
}
