import { NextResponse } from "next/server";
import { db } from "@/db";
import { leases, documents, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


function hashShort(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return "0x" + h.toString(16).padStart(8, "0");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const renewals: Array<{
      leaseId: number;
      newMonthlyRent: number;
      model: string;
    }> = body.renewals ?? [];

    if (!Array.isArray(renewals) || renewals.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No renewals provided" },
        { status: 400 },
      );
    }

    for (const r of renewals) {
      const rows = await db
        .select()
        .from(leases)
        .where(eq(leases.id, r.leaseId));
      const lease = rows[0];
      if (!lease) continue;

      const start = new Date(lease.endDate) > new Date()
        ? new Date(lease.endDate)
        : new Date();
      const end = new Date(start);
      end.setFullYear(end.getFullYear() + 1);

      await db
        .update(leases)
        .set({
          monthlyRent: String(r.newMonthlyRent),
          startDate: start,
          endDate: end,
          status: "active",
          signedStatus: "PENDING_SIGNATURE",
          renewalModel: r.model,
        })
        .where(eq(leases.id, r.leaseId));

      await db.insert(documents).values({
        orgId: lease.orgId,
        name: `Renewal Extension — Lease #${lease.id} (Unit ${lease.unitId})`,
        category: "RENEWAL",
        signedStatus: "PENDING_SIGNATURE",
        hash: hashShort(`renewal-${lease.id}-${Date.now()}`),
      });

      await db.insert(auditLogs).values({
        orgId: lease.orgId,
        actorName: "Amina Ngo Bassa",
        action: "Renewed lease",
        entity: `Lease #${lease.id}`,
        details: `New monthly rent ${r.newMonthlyRent} FCFA · ${r.model} model`,
      });
    }

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("renew error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to renew lease" },
      { status: 500 },
    );
  }
}
