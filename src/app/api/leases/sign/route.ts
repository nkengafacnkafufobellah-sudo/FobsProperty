import { NextResponse } from "next/server";
import { db } from "@/db";
import { leases, documents, auditLogs, verificationDocs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const leaseId = Number(body.leaseId);
    const party = String(body.party ?? "Tenant");

    const rows = await db.select().from(leases).where(eq(leases.id, leaseId));
    const lease = rows[0];
    if (!lease) {
      return NextResponse.json({ ok: false, error: "Lease not found" }, { status: 404 });
    }

    // Tenants must have a National ID on file before signing property documents
    if (body.party && String(body.party).toLowerCase() !== "landlord") {
      const docs = await db
        .select()
        .from(verificationDocs)
        .where(eq(verificationDocs.userId, lease.tenantId));
      const hasNationalId = docs.some((d) => d.docType === "NATIONAL_ID");
      if (!hasNationalId) {
        return NextResponse.json(
          { ok: false, error: "A verified National ID is required before signing property documents" },
          { status: 403 },
        );
      }
    }

    // PENDING_SIGNATURE → SIGNED → COUNTERSIGNED
    const next =
      lease.signedStatus === "PENDING_SIGNATURE"
        ? "SIGNED"
        : lease.signedStatus === "SIGNED"
          ? "COUNTERSIGNED"
          : lease.signedStatus;

    await db.update(leases).set({ signedStatus: next }).where(eq(leases.id, leaseId));

    // Also update the latest matching renewal/lease document
    const docRows = await db
      .select()
      .from(documents)
      .where(eq(documents.orgId, lease.orgId));
    const matchingDoc = docRows.find((d) => d.name.includes(`Lease #${lease.id}`) || d.name.includes(`lease-${lease.id}`));
    if (matchingDoc) {
      await db
        .update(documents)
        .set({ signedStatus: next })
        .where(eq(documents.id, matchingDoc.id));
    }

    await db.insert(auditLogs).values({
      orgId: lease.orgId,
      actorName: party,
      action: "Signed document",
      entity: `Lease #${lease.id}`,
      details: `E-signature status → ${next}`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, signedStatus: next });
  } catch (err) {
    console.error("sign error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to sign" },
      { status: 500 },
    );
  }
}
