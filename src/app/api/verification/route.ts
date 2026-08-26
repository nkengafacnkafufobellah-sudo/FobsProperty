import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, verificationDocs, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


const REQUIRED_TYPES = ["NATIONAL_ID", "PROPERTY_TITLE", "TAX_CERT", "PROOF_OF_ADDRESS"];

// Submit the full set of required KYC documents for a landlord.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = Number(body.userId);
    const user = (await db.select().from(users).where(eq(users.id, userId)))[0];
    if (!user) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    const existing = await db
      .select()
      .from(verificationDocs)
      .where(eq(verificationDocs.userId, userId));
    const existingTypes = new Set(existing.map((d) => d.docType));

    const missing = REQUIRED_TYPES.filter((t) => !existingTypes.has(t));
    const fileNames: Record<string, string> = {
      NATIONAL_ID: `national-id-${userId}.pdf`,
      PROPERTY_TITLE: `property-title-${userId}.pdf`,
      TAX_CERT: `tax-registration-${userId}.pdf`,
      PROOF_OF_ADDRESS: `proof-of-address-${userId}.pdf`,
    };

    for (const t of missing) {
      await db.insert(verificationDocs).values({
        orgId: user.orgId,
        userId,
        docType: t,
        status: "pending",
        fileName: fileNames[t] ?? `${t}.pdf`,
      });
    }

    await db.update(users).set({ kycStatus: "pending" }).where(eq(users.id, userId));

    await db.insert(auditLogs).values({
      orgId: user.orgId,
      actorName: user.name,
      action: "Submitted KYC documents",
      entity: `User #${userId}`,
      details: `${missing.length} documents queued for verification`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, submitted: missing.length });
  } catch (err) {
    console.error("verification submit error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to submit documents" },
      { status: 500 },
    );
  }
}

// Approve / reject a verification document (superadmin).
export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    const status = String(body.status); // verified | pending

    const doc = (await db.select().from(verificationDocs).where(eq(verificationDocs.id, id)))[0];
    if (!doc) {
      return NextResponse.json({ ok: false, error: "Document not found" }, { status: 404 });
    }

    await db
      .update(verificationDocs)
      .set({ status, verifiedAt: status === "verified" ? new Date() : null })
      .where(eq(verificationDocs.id, id));

    // If all docs verified → mark the user verified
    const allDocs = await db
      .select()
      .from(verificationDocs)
      .where(eq(verificationDocs.userId, doc.userId));
    const allVerified =
      allDocs.length >= REQUIRED_TYPES.length &&
      allDocs.every((d) => d.status === "verified");
    if (allVerified) {
      await db.update(users).set({ kycStatus: "verified" }).where(eq(users.id, doc.userId));
    }

    await db.insert(auditLogs).values({
      orgId: doc.orgId,
      actorName: "Platform Root Admin",
      action: status === "verified" ? "Verified document" : "Rejected document",
      entity: `Verification doc #${id}`,
      details: `${doc.docType} → ${status}`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("verification update error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update verification" },
      { status: 500 },
    );
  }
}
