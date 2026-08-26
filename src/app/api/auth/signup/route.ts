import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, units, leases, verificationDocs, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


const AVATAR_COLORS = ["#0ea5e9", "#f59e0b", "#10b981", "#ef4444", "#3b82f6", "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#d946ef"];

function genCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const password = String(body.password ?? "");
    const unitId = Number(body.unitId ?? 0);
    const nationalIdFile = String(body.nationalIdFile ?? "").trim();

    if (!name || !username || !email || !phone) {
      return NextResponse.json(
        { ok: false, error: "Username, name, email and phone are required" },
        { status: 400 },
      );
    }
    if (!password || password.length < 4) {
      return NextResponse.json(
        { ok: false, error: "Password must be at least 4 characters" },
        { status: 400 },
      );
    }

    // Validate username format
    if (!/^[a-z0-9._-]+$/.test(username)) {
      return NextResponse.json(
        { ok: false, error: "Username may only contain letters, numbers, dots, dashes and underscores" },
        { status: 400 },
      );
    }

    const usernameExists = await db.select().from(users).where(eq(users.username, username));
    if (usernameExists.length > 0) {
      return NextResponse.json({ ok: false, error: "This username is already taken" }, { status: 409 });
    }

    const emailExists = await db.select().from(users).where(eq(users.email, email));
    if (emailExists.length > 0) {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists" },
        { status: 409 },
      );
    }

    // Validate unit if provided
    let unit: (typeof units.$inferSelect) | undefined;
    if (unitId) {
      const u = await db.select().from(units).where(eq(units.id, unitId));
      unit = u[0];
      if (!unit || unit.status !== "vacant") {
        return NextResponse.json(
          { ok: false, error: "Selected unit is not available" },
          { status: 400 },
        );
      }
      // If a property is being signed, a National ID is required
      if (!nationalIdFile) {
        return NextResponse.json(
          { ok: false, error: "A National ID is required to sign property documents" },
          { status: 400 },
        );
      }
    }

    const emailCode = genCode();

    // Create the tenant account
    const created = await db
      .insert(users)
      .values({
        orgId: unit?.orgId ?? 1,
        name,
        username,
        email,
        phone,
        role: "tenant",
        avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        kycStatus: "unverified",
        pin: password,
        emailVerified: false,
        emailCode,
      })
      .returning();
    const user = created[0];

    // If a National ID was uploaded, record it as a pending verification doc
    if (nationalIdFile) {
      await db.insert(verificationDocs).values({
        orgId: user.orgId,
        userId: user.id,
        docType: "NATIONAL_ID",
        status: "pending",
        fileName: nationalIdFile,
      });
    }

    // If a unit was selected, bind a lease and mark it occupied
    let leaseId: number | null = null;
    if (unit) {
      const start = new Date();
      const end = new Date();
      end.setFullYear(end.getFullYear() + 1);

      const lease = await db
        .insert(leases)
        .values({
          orgId: unit.orgId,
          propertyId: unit.propertyId,
          unitId: unit.id,
          tenantId: user.id,
          startDate: start,
          endDate: end,
          monthlyRent: unit.monthlyRent,
          currency: unit.currency,
          securityDeposit: String(Number(unit.monthlyRent) * 2),
          status: "active",
          signedStatus: "PENDING_SIGNATURE",
          renewalModel: "FREEZE",
        })
        .returning();
      leaseId = lease[0].id;

      await db
        .update(units)
        .set({ status: "occupied", tenantId: user.id })
        .where(eq(units.id, unit.id));
    }

    await db.insert(auditLogs).values({
      orgId: user.orgId,
      actorName: name,
      action: "Signed up",
      entity: "Tenant account",
      details: unit
        ? `Registered (@${username}) and applied for unit ${unit.unitNumber}`
        : `Registered new tenant account (@${username})`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({
      ok: true,
      data,
      userId: user.id,
      leaseId,
      emailCode, // returned for the demo (simulates the verification email)
      message: `Verification code sent to ${email}`,
    });
  } catch (err) {
    console.error("signup error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to create account" },
      { status: 500 },
    );
  }
}
